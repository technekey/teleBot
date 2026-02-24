const express = require('express');
const cors = require('cors');
const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { exec, execFile } = require('child_process');
const multer = require('multer');
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');

try {
    require('dotenv').config({ path: path.join(__dirname, '../../.env') });
} catch (e) {
    console.warn("Dotenv not found or failed to load.");
}

// --- Constants & Paths ---
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "CHANGE_THIS_IN_ENV_FILE_PLEASE";
const ROOT_DIR = path.join(__dirname, '../../');
const DATA_DIR = path.join(__dirname, '../data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const SUBSCRIBERS_FILE = path.join(DATA_DIR, 'subscribers.json');
const AUTOMATIONS_FILE = path.join(DATA_DIR, 'automations.json');
const KEYBOARDS_FILE = path.join(DATA_DIR, 'keyboards.json');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const CLIENT_BUILD_DIR = path.join(__dirname, '../client/dist');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// --- Express Server Initialization ---
const app = express();
app.use(cors());
app.use(express.json());

// File Upload Config
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR);
}
const upload = multer({ dest: UPLOADS_DIR });

// Global Error Handler
app.use((err, req, res, next) => {
    console.error("Unhandled Error:", err);
    res.status(500).json({ error: "Internal Server Error" });
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception thrown:', err);
    process.exit(1);
});

if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// --- Data Management ---
const getSettings = () => {
    try {
        if (!fs.existsSync(SETTINGS_FILE)) return { isConfigured: false };
        return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    } catch (e) { return { isConfigured: false }; }
};

const saveSettings = (data) => {
    const current = getSettings();
    const newSettings = { ...current, ...data };
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(newSettings, null, 2));
    return newSettings;
};

const getAutomations = () => {
    try {
        if (fs.existsSync(AUTOMATIONS_FILE)) return JSON.parse(fs.readFileSync(AUTOMATIONS_FILE, 'utf8')).automations || [];
    } catch (e) {}
    return [];
};

const saveAutomations = (list) => {
    fs.writeFileSync(AUTOMATIONS_FILE, JSON.stringify({ automations: list }, null, 2));
};

const getKeyboard = () => {
    try {
        if (fs.existsSync(KEYBOARDS_FILE)) return JSON.parse(fs.readFileSync(KEYBOARDS_FILE, 'utf8'));
    } catch (e) {}
    return { keyboard: [], resize_keyboard: true };
};

const saveKeyboard = (data) => {
    fs.writeFileSync(KEYBOARDS_FILE, JSON.stringify(data, null, 2));
};

const getSubscribers = () => {
    try {
        if (fs.existsSync(SUBSCRIBERS_FILE)) {
            const data = JSON.parse(fs.readFileSync(SUBSCRIBERS_FILE, 'utf8'));
            let subs = data.subscribers || [];
            if (subs.length > 0 && typeof subs[0] === 'number') {
                subs = subs.map(id => ({ id, name: 'Legacy', status: 'active', role: 'user', joinedAt: new Date().toISOString() }));
                saveSubscribers(subs);
            }
            return subs;
        }
    } catch (e) {}
    return [];
};

const saveSubscribers = (subs) => {
    fs.writeFileSync(SUBSCRIBERS_FILE, JSON.stringify({ subscribers: subs }, null, 2));
};

const getHistory = () => {
    try {
        if (fs.existsSync(HISTORY_FILE)) {
            return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')).history || [];
        }
    } catch (e) {}
    return [];
};

const logEvent = (type, user, details) => {
    let history = getHistory();
    const event = {
        id: Date.now() + Math.random(),
        timestamp: new Date().toISOString(),
        type,
        user: { id: user.id, name: user.name || 'Unknown' },
        details
    };
    history.unshift(event);
    if (history.length > 1000) {
        history = history.slice(0, 1000);
    }
    try { 
        fs.writeFileSync(HISTORY_FILE, JSON.stringify({ history }, null, 2)); 
    } catch (e) {
        console.error("Failed to save history:", e);
    }
};

// --- Bot Manager ---
let bot = null;
const pendingConfirmations = new Map();
const pending2FA = new Map();
const userRateLimits = new Map();
const catchAllRateLimits = new Map();
const userActivity = new Map(); // For configurable rate limits

const sendAdminAlert = (message, options = {}) => {
    const admins = getSubscribers().filter(s => s.role === 'admin' && s.status === 'active');
    admins.forEach(admin => {
        bot.sendMessage(admin.id, message, { parse_mode: 'Markdown', ...options }).catch(() => {});
    });
};

const transformKeyboardForTelegram = (keyboardData) => {
    if (!keyboardData || !keyboardData.keyboard) return { keyboard: [], resize_keyboard: true };
    return {
        ...keyboardData,
        keyboard: keyboardData.keyboard.map(row => 
            row.map(btn => ({ text: btn.label || btn.text || "Button" }))
        )
    };
};

const executeScript = (automation, args, chatId, user) => {
    // Split the script field into executable and hardcoded arguments
    const scriptParts = automation.script.trim().split(/\s+/);
    const rawExecutable = scriptParts[0];
    const hardcodedArgs = scriptParts.slice(1);

    const scriptPath = path.isAbsolute(rawExecutable) 
        ? rawExecutable 
        : path.resolve(ROOT_DIR, rawExecutable);

    if (!fs.existsSync(scriptPath)) {
        bot.sendMessage(chatId, `Script missing: ${scriptPath}`);
        logEvent('error', user, `Script missing: ${scriptPath}`);
        return;
    }

    // Combine hardcoded dashboard args with dynamic Telegram args
    const allArgs = [...hardcodedArgs, ...args];
    
    const displayArgs = allArgs.join(' ');
    logEvent('automation', user, `Executing: ${automation.command} ${displayArgs}`);
    bot.sendMessage(chatId, `Running: ${automation.command} ${displayArgs}...`).catch(() => {});

    execFile(scriptPath, allArgs, (error, stdout, stderr) => {
        const output = stdout.trim() || stderr.trim() || "Executed.";
        if (error) {
            bot.sendMessage(chatId, `❌ Error:\n${output}`);
            logEvent('error', user, `Failed ${automation.command}: ${error.message}`);
            sendAdminAlert(`⚠️ **Automation Error**\nUser: ${user.name}\nCommand: \`${automation.command}\`\nError:\n\`\`\`\n${output.slice(0, 200)}\n\`\`\``);
        } else {
            bot.sendMessage(chatId, `✅ Output:\n\n${output}\n\n`, { parse_mode: 'Markdown' });
            logEvent('automation', user, `Success: ${automation.command}`);
        }
    });
};

const startBot = async () => {
    const settings = getSettings();
    if (bot) {
        try { await bot.stopPolling(); } catch (e) {}
        bot = null;
    }

    if (settings.botToken) {
        try {
            bot = new TelegramBot(settings.botToken, { polling: true });
            console.log("Bot started.");

            bot.on('message', (msg) => {
                if (!msg.text) return;
                
                const chatId = msg.chat.id;
                const subs = getSubscribers();
                let user = subs.find(s => s.id === chatId);
                
                // Rate Limiting Logic
                const s = getSettings();
                const limits = s.rateLimits || {
                    subscribers: { perMinute: 20, perHour: 100, perDay: 1000 },
                    nonSubscribers: { perMinute: 5, perHour: 20, perDay: 50 },
                    invalidCommands: { cooldownSeconds: 5 }
                };

                let activity = userActivity.get(chatId);
                const now = Date.now();
                if (!activity) {
                    activity = { 
                        minute: { count: 0, start: now }, 
                        hour: { count: 0, start: now }, 
                        day: { count: 0, start: now } 
                    };
                    userActivity.set(chatId, activity);
                }

                // Reset counters if windows expired
                if (now - activity.minute.start > 60000) { activity.minute = { count: 0, start: now }; }
                if (now - activity.hour.start > 3600000) { activity.hour = { count: 0, start: now }; }
                if (now - activity.day.start > 86400000) { activity.day = { count: 0, start: now }; }

                const userLimits = (user && user.status === 'active') ? limits.subscribers : limits.nonSubscribers;
                
                if (activity.minute.count >= userLimits.perMinute || 
                    activity.hour.count >= userLimits.perHour || 
                    activity.day.count >= userLimits.perDay) {
                    
                    // Only warn once per minute
                    if (now - (activity.lastWarn || 0) > 60000) {
                        bot.sendMessage(chatId, "⚠️ Rate limit exceeded. Please slow down.");
                        activity.lastWarn = now;
                    }
                    return;
                }

                activity.minute.count++;
                activity.hour.count++;
                activity.day.count++;

                // 0. Check for pending 2FA code
                const p2fa = pending2FA.get(chatId);
                if (p2fa && msg.text.match(/^\d{6}$/)) {
                    const settings = getSettings();
                    const verified = speakeasy.totp.verify({
                        secret: settings.twoFactorSecret,
                        encoding: 'base32',
                        token: msg.text,
                        window: 1 // Allow 30s before/after
                    });

                    if (verified) {
                        bot.sendMessage(chatId, "✅ 2FA Verified.");
                        const { automation, args, user } = p2fa;
                        if (automation.type === 'response') {
                            bot.sendMessage(chatId, automation.response || "No response configured.");
                            logEvent('automation', user, `Triggered response (2FA): ${automation.command}`);
                        } else {
                            executeScript(automation, args, chatId, user);
                        }
                        pending2FA.delete(chatId);
                    } else {
                        bot.sendMessage(chatId, "❌ Invalid 2FA code. Please try again or type another command to cancel.");
                    }
                    return;
                } else if (p2fa) {
                    // If they send anything else, cancel 2FA
                    pending2FA.delete(chatId);
                }

                // 1. Keyboard Label Mapping
                const kbData = getKeyboard();
                let effectiveText = msg.text;
                if (kbData && kbData.keyboard) {
                    for (const row of kbData.keyboard) {
                        for (const btn of row) {
                            if ((btn.label || btn.text) === msg.text && btn.command) {
                                effectiveText = btn.command;
                                // Auto-prepend slash if missing
                                if (!effectiveText.startsWith('/')) {
                                    effectiveText = '/' + effectiveText;
                                }
                                break;
                            }
                        }
                    }
                }

                // 2. Logging for Active Users
                if (user && user.status === 'active') {
                    logEvent('message', user, msg.text);
                }

                const parts = effectiveText.trim().split(/\s+/);
                const command = parts[0].toLowerCase();
                const args = parts.slice(1);

                // 3. Core Commands (Available to specific statuses)
                
                // START
                if (command === '/start') {
                    const s = getSettings();
                    const rawKb = getKeyboard();
                    const kb = transformKeyboardForTelegram(rawKb);
                    const options = kb.keyboard.length > 0 ? {
                        reply_markup: { keyboard: kb.keyboard, resize_keyboard: true }
                    } : {};
                    bot.sendMessage(chatId, s.greeting || "Hello!", options);
                    return;
                }

                // MENU
                if (command === '/menu') {
                    if (user && user.status === 'active') {
                        const rawKb = getKeyboard();
                        const kb = transformKeyboardForTelegram(rawKb);
                        if (kb.keyboard.length > 0) {
                            bot.sendMessage(chatId, "📱 **Main Menu**", {
                                parse_mode: 'Markdown',
                                reply_markup: { keyboard: kb.keyboard, resize_keyboard: true }
                            });
                        } else {
                            bot.sendMessage(chatId, "No menu configured.");
                        }
                    }
                    return;
                }

                // SUBSCRIBE
                if (command === '/subscribe') {
                    if (user) {
                        bot.sendMessage(chatId, user.status === 'active' ? "Already subscribed." : "Pending/Banned.");
                    } else {
                        const s = getSettings();
                        const providedCode = args.join(' ').trim();
                        let status = 'pending';
                        
                        if (s.secretCode && providedCode === s.secretCode) {
                            status = 'active';
                        }

                        user = {
                            id: chatId,
                            name: msg.from.first_name || 'User',
                            username: msg.from.username,
                            status: status,
                            role: 'user', 
                            joinedAt: new Date().toISOString()
                        };
                        subs.push(user);
                        saveSubscribers(subs);
                        
                        bot.sendMessage(chatId, status === 'active' ? "✅ You are now subscribed!" : "Request sent.");
                        if (status === 'pending') {
                            sendAdminAlert(`🔔 **New Subscriber Request**\nName: ${msg.from.first_name}\nUser: @${msg.from.username || 'N/A'}\nID: \`${chatId}\``, {
                                reply_markup: {
                                    inline_keyboard: [[
                                        { text: '✅ Approve', callback_data: `approve_sub:${chatId}` },
                                        { text: '❌ Deny', callback_data: `deny_sub:${chatId}` }
                                    ]]
                                }
                            });
                        }
                    }
                    return;
                }

                // Following commands require ACTIVE status
                // s is already defined above from rate limit block
                if (!user || user.status !== 'active') {
                    // Even if not active, let's respond to unknown commands if catch-all is enabled
                    // This provides better UX than silence
                    if (s.enableCatchAll) {
                        const lastCatchAll = catchAllRateLimits.get(chatId) || 0;
                        const cooldown = (s.rateLimits?.invalidCommands?.cooldownSeconds || 5) * 1000;
                        if (now - lastCatchAll > cooldown) {
                            catchAllRateLimits.set(chatId, now);
                            logEvent('warning', user, `Unknown command (Inactive): ${command}`);
                            bot.sendMessage(chatId, "You are not active. Please use /subscribe to join.");
                        }
                    }
                    return;
                }

                // HELP
                if (command === '/help') {
                    const isAdmin = user.role === 'admin';
                    const autos = getAutomations().filter(a => a.enabled);

                    let helpText = "🤖 **Available Commands**\n\n";
                    helpText += "• /subscribe - Manage subscription\n";
                    helpText += "• /unsubscribe - Stop receiving messages\n";
                    helpText += "• /help - Show this menu\n\n";

                    // ONLY show automation commands to Admins
                    if (isAdmin) {
                        const allowedAutos = autos;
                        if (allowedAutos.length > 0) {
                            helpText += "**Automation:**\n";
                            allowedAutos.forEach(a => { helpText += `• ${a.command}\n`; });
                        }
                    }
                    bot.sendMessage(chatId, helpText, { parse_mode: 'Markdown' });
                    return;
                }

                // UNSUBSCRIBE
                if (command === '/unsubscribe') {
                    const index = subs.findIndex(s => s.id === chatId);
                    if (index !== -1) {
                        subs.splice(index, 1);
                        saveSubscribers(subs);
                        bot.sendMessage(chatId, "Unsubscribed.");
                    }
                    return;
                }

                // 4. Rate Limit (Only for Automations)
                const lastTime = userRateLimits.get(chatId) || 0;
                if (now - lastTime < 2000) return;
                userRateLimits.set(chatId, now);

                // 5. Automation Commands
                const autos = getAutomations();
                const automation = autos.find(a => a.command.toLowerCase() === command && a.enabled);

                if (automation) {
                    const restrictMode = s.restrictAutomationsToAdmins === true;
                    
                    // If restricted and user is not admin, treat it as an unknown command
                    if (restrictMode && user.role !== 'admin') {
                        if (s.enableCatchAll) {
                            const lastCatchAll = catchAllRateLimits.get(chatId) || 0;
                            const cooldown = (s.rateLimits?.invalidCommands?.cooldownSeconds || 5) * 1000;
                            if (now - lastCatchAll > cooldown) {
                                catchAllRateLimits.set(chatId, now);
                                logEvent('warning', user, `Access denied to automation: ${command}`);
                                bot.sendMessage(chatId, s.catchAllMessage || "Please type /help for valid options.");
                            }
                        }
                        return;
                    }

                    if (automation.requires2FA && s.twoFactorEnabled) {
                        pending2FA.set(chatId, { automation, args, user });
                        bot.sendMessage(chatId, "🔐 **2FA Required**\nPlease enter the 6-digit code from your authenticator app.", { parse_mode: 'Markdown' });
                        return;
                    }

                    if (automation.requiresConfirmation) {
                        const confirmId = Date.now().toString();
                        pendingConfirmations.set(confirmId, { automation, args, user, chatId });
                        bot.sendMessage(chatId, `⚠️ **Confirmation Required**\nExecute ${command} ${args.length > 0 ? `with args: \`${args.join(' ')}\`` : ''}?`, {
                            parse_mode: 'Markdown',
                            reply_markup: {
                                inline_keyboard: [[
                                    { text: '✅ Yes', callback_data: `confirm:${confirmId}:yes` },
                                    { text: '❌ No', callback_data: `confirm:${confirmId}:no` }
                                ]]
                            }
                        });
                        return;
                    }
                    
                    if (automation.type === 'response') {
                        bot.sendMessage(chatId, automation.response || "No response configured.");
                        logEvent('automation', user, `Triggered response: ${automation.command}`);
                    } else {
                        // Default to script
                        executeScript(automation, args, chatId, user);
                    }
                } else {
                    // 6. Catch-all for unknown commands
                    if (s.enableCatchAll) {
                        const lastCatchAll = catchAllRateLimits.get(chatId) || 0;
                        const cooldown = (s.rateLimits?.invalidCommands?.cooldownSeconds || 5) * 1000;
                        
                        // Configurable cooldown for catch-all
                        if (now - lastCatchAll > cooldown) {
                            catchAllRateLimits.set(chatId, now);
                            console.log(`Catch-all triggered for command: ${command} from user: ${user ? user.name : 'Unknown'}`);
                            logEvent('warning', user, `Unknown command: ${command}`);
                            bot.sendMessage(chatId, s.catchAllMessage || "Please type /help for valid options.");
                        }
                    }
                }
            });

            bot.on('callback_query', (query) => {
                const chatId = query.message.chat.id;
                const data = query.data;

                // Handle Subscription Approvals
                if (data.startsWith('approve_sub:') || data.startsWith('deny_sub:')) {
                    const parts = data.split(':');
                    const action = parts[0];
                    const targetId = parseInt(parts[1]);
                    const subs = getSubscribers();
                    const targetUser = subs.find(s => s.id === targetId);

                    if (!targetUser) {
                        bot.answerCallbackQuery(query.id, { text: "User not found or already processed." });
                        return;
                    }

                    if (action === 'approve_sub') {
                        targetUser.status = 'active';
                        saveSubscribers(subs);
                        bot.sendMessage(targetId, "✅ Your subscription request has been approved!");
                        bot.editMessageText(query.message.text + "\n\n✅ **Approved**", {
                            chat_id: chatId,
                            message_id: query.message.message_id,
                            parse_mode: 'Markdown'
                        });
                        logEvent('system', { id: chatId, name: 'Admin' }, `Approved user ${targetId}`);
                    } else {
                        // Deny: Remove user
                        const newSubs = subs.filter(s => s.id !== targetId);
                        saveSubscribers(newSubs);
                        bot.sendMessage(targetId, "❌ Your subscription request was denied.").catch(() => {});
                        bot.editMessageText(query.message.text + "\n\n❌ **Denied**", {
                            chat_id: chatId,
                            message_id: query.message.message_id,
                            parse_mode: 'Markdown'
                        });
                        logEvent('system', { id: chatId, name: 'Admin' }, `Denied user ${targetId}`);
                    }
                    bot.answerCallbackQuery(query.id);
                    return;
                }

                if (data.startsWith('confirm:')) {
                    const parts = data.split(':');
                    const confirmId = parts[1];
                    const action = parts[2];
                    
                    const pending = pendingConfirmations.get(confirmId);

                    if (!pending) {
                        bot.answerCallbackQuery(query.id, { text: "Session expired or invalid." });
                        return;
                    }

                    // Remove buttons
                    bot.editMessageReplyMarkup({ inline_keyboard: [] }, { chat_id: chatId, message_id: query.message.message_id });

                    if (action === 'yes') {
                        bot.sendMessage(chatId, "Confirmed.");
                        if (pending.automation.type === 'response') {
                            bot.sendMessage(chatId, pending.automation.response || "No response configured.");
                            logEvent('automation', pending.user, `Triggered response: ${pending.automation.command}`);
                        } else {
                            executeScript(pending.automation, pending.args, chatId, pending.user);
                        }
                    } else {
                        bot.sendMessage(chatId, "Cancelled.");
                        logEvent('automation', pending.user, `Cancelled: ${pending.automation.command}`);
                    }

                    pendingConfirmations.delete(confirmId);
                    bot.answerCallbackQuery(query.id);
                }
            });

            bot.on('polling_error', (error) => {
                if (error.code !== 'EFATAL') {
                    console.error(`Bot Error: ${error.code}`, error.message || error);
                }
            });

        } catch (e) {
            console.error("Bot Start Error:", e.message);
        }
    }
};

startBot();

const authenticate = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Invalid token" });
        req.user = user;
        next();
    });
};

// --- Routes ---
app.get('/api/setup-status', (req, res) => {
    const settings = getSettings();
    res.json({ isConfigured: !!settings.passwordHash, botRunning: !!bot });
});

app.post('/api/setup', async (req, res) => {
    const settings = getSettings();
    if (settings.isConfigured === true) return res.status(403).json({ error: "Configured." });
    
    const { password, botToken, adminChatId } = req.body;
    if (!password || !botToken) return res.status(400).json({ error: "Missing fields." });
    
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);
    
    saveSettings({ passwordHash: hash, botToken, isConfigured: true, restrictAutomationsToAdmins: false });
    
    if (adminChatId) {
        let subs = getSubscribers();
        if (!subs.find(s => s.id === parseInt(adminChatId))) {
            subs.push({
                id: parseInt(adminChatId),
                name: 'Admin',
                status: 'active',
                role: 'admin',
                joinedAt: new Date().toISOString()
            });
            saveSubscribers(subs);
        }
    }
    startBot();
    res.json({ success: true });
});

app.post('/api/login', async (req, res) => {
    const { password } = req.body;
    const settings = getSettings();
    if (!settings.passwordHash) return res.status(400).json({ error: "Not configured." });
    const isValid = await bcrypt.compare(password, settings.passwordHash);
    if (!isValid) return res.status(401).json({ error: "Invalid password" });
    const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token });
});

// --- Protected Routes ---
const os = require('os');

// ... (existing imports)

// --- System Stats Helper ---
const getSystemStats = async () => {
    return new Promise((resolve) => {
        const stats = {
            cpu: os.loadavg(), // Returns [1m, 5m, 15m]
            mem: {
                total: os.totalmem(),
                free: os.freemem(),
                used: os.totalmem() - os.freemem()
            },
            uptime: os.uptime(),
            disk: { used: 'N/A', total: 'N/A', percent: 0 },
            temp: 'N/A',
            serverTime: new Date().toISOString()
        };

        // Disk usage
        exec('df -h / --output=size,used,pcent', (err, stdout) => {
            if (!err) {
                const lines = stdout.trim().split('\n');
                if (lines.length > 1) {
                    // Trim line to avoid empty first element if there's leading padding
                    const parts = lines[1].trim().split(/\s+/);
                    stats.disk = {
                        total: parts[0],
                        used: parts[1],
                        percent: parseInt(parts[2].replace('%', ''))
                    };
                }
            }

            // CPU Temp (Raspberry Pi / Linux specific)
            exec('cat /sys/class/thermal/thermal_zone0/temp', (err2, stdout2) => {
                if (!err2) {
                    stats.temp = Math.round(parseInt(stdout2) / 1000);
                }
                resolve(stats);
            });
        });
    });
};

app.get('/api/system-stats', authenticate, async (req, res) => {
    const stats = await getSystemStats();
    res.json(stats);
});

app.get('/api/dashboard', authenticate, (req, res) => {
    const subs = getSubscribers();
    res.json({
        botRunning: !!bot, 
        subscriberCount: subs.filter(s => s.status === 'active').length, 
        pendingCount: subs.filter(s => s.status === 'pending').length 
    });
});

app.get('/api/subscribers', authenticate, (req, res) => res.json(getSubscribers()));

app.post('/api/subscribers', authenticate, (req, res) => {
    const { chatId, name } = req.body;
    console.log(`Add subscriber attempt: ID=${chatId}, Name=${name}`);
    if (!chatId) return res.status(400).json({ error: "ID required" });
    let subs = getSubscribers();
    const id = parseInt(chatId);
    if (isNaN(id)) {
        console.log("Invalid ID provided:", chatId);
        return res.status(400).json({ error: "Invalid ID" });
    }
    if (!subs.find(s => s.id === id)) {
        subs.push({ id, name: name || 'Manual', status: 'active', role: 'user', joinedAt: new Date().toISOString() });
        saveSubscribers(subs);
        console.log("Subscriber added successfully");
        res.json({ success: true });
    } else {
        console.log("Subscriber already exists");
        res.json({ success: false });
    }
});

app.put('/api/subscribers/:id/status', authenticate, (req, res) => {
    const id = parseInt(req.params.id);
    let subs = getSubscribers();
    const user = subs.find(s => s.id === id);
    if (user) {
        user.status = req.body.status;
        saveSubscribers(subs);
        if (bot && req.body.status === 'active') bot.sendMessage(id, "Approved!");
        res.json({ success: true });
    } else {
        res.status(404).json({ error: "Not found" });
    }
});

app.put('/api/subscribers/:id/role', authenticate, (req, res) => {
    const id = parseInt(req.params.id);
    const { role } = req.body;
    let subs = getSubscribers();
    const user = subs.find(s => s.id === id);
    if (user) {
        user.role = role;
        saveSubscribers(subs);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: "Not found" });
    }
});

app.delete('/api/subscribers/:id', authenticate, (req, res) => {
    const id = parseInt(req.params.id);
    let subs = getSubscribers();
    saveSubscribers(subs.filter(s => s.id !== id));
    res.json({ success: true });
});

// Updated Send Route with Attachment Support
app.post('/api/send', authenticate, upload.single('file'), async (req, res) => {
    if (!bot) return res.status(503).json({ error: "Bot offline" });
    
    const message = req.body.message || '';
    const file = req.file;
    const subs = getSubscribers().filter(s => s.status === 'active');
    
    let sent = 0;
    let failed = 0;

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    for (const sub of subs) {
        try {
            if (file) {
                const stream = fs.createReadStream(file.path);
                const options = { caption: message, parse_mode: 'Markdown' };
                
                if (file.mimetype.startsWith('image/')) {
                    await bot.sendPhoto(sub.id, stream, options);
                } else {
                    await bot.sendDocument(sub.id, stream, options);
                }
            } else if (message) {
                await bot.sendMessage(sub.id, message, { parse_mode: 'Markdown' });
            }
            sent++;
        } catch (e) {
            console.error(`Failed to send to ${sub.id}:`, e.message);
            failed++;
        }
        await sleep(50);
    }

    if (file && fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
    }

    res.json({ sent, failed, total: subs.length });
});

app.get('/api/settings', authenticate, (req, res) => {
    const s = getSettings();
    res.json({
        botToken: s.botToken, 
        greeting: s.greeting,
        secretCode: s.secretCode,
        twoFactorEnabled: s.twoFactorEnabled || false,
        restrictAutomationsToAdmins: s.restrictAutomationsToAdmins || false,
        enableCatchAll: s.enableCatchAll || false,
        catchAllMessage: s.catchAllMessage || "Please type /help for valid options.",
        rateLimits: s.rateLimits || {
            subscribers: { perMinute: 20, perHour: 100, perDay: 1000 },
            nonSubscribers: { perMinute: 5, perHour: 20, perDay: 50 },
            invalidCommands: { cooldownSeconds: 5 }
        }
    });
});

app.post('/api/2fa/setup', authenticate, async (req, res) => {
    const secret = speakeasy.generateSecret({ name: `TeleBot (${req.hostname})` });
    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url);
    res.json({ secret: secret.base32, qrCode: qrCodeUrl });
});

app.post('/api/2fa/verify', authenticate, (req, res) => {
    const { token, secret } = req.body;
    const verified = speakeasy.totp.verify({
        secret: secret,
        encoding: 'base32',
        token: token
    });

    if (verified) {
        saveSettings({ twoFactorSecret: secret, twoFactorEnabled: true });
        res.json({ success: true });
    } else {
        res.status(400).json({ error: "Invalid code" });
    }
});

app.post('/api/2fa/disable', authenticate, (req, res) => {
    saveSettings({ twoFactorEnabled: false, twoFactorSecret: null });
    res.json({ success: true });
});

app.post('/api/settings', authenticate, async (req, res) => {
    const { botToken, greeting, password, restrictAutomationsToAdmins, secretCode, enableCatchAll, catchAllMessage, rateLimits } = req.body;
    const current = getSettings();
    const updates = {};
    
    if (greeting !== undefined) updates.greeting = greeting;
    if (restrictAutomationsToAdmins !== undefined) updates.restrictAutomationsToAdmins = restrictAutomationsToAdmins;
    if (secretCode !== undefined) updates.secretCode = secretCode;
    if (enableCatchAll !== undefined) updates.enableCatchAll = enableCatchAll;
    if (catchAllMessage !== undefined) updates.catchAllMessage = catchAllMessage;
    if (rateLimits !== undefined) updates.rateLimits = rateLimits;
    if (botToken && botToken !== current.botToken) updates.botToken = botToken;
    if (password) {
        const salt = await bcrypt.genSalt(10);
        updates.passwordHash = await bcrypt.hash(password, salt);
    }
    
    saveSettings(updates);
    if (updates.botToken) startBot();
    res.json({ success: true });
});

app.get('/api/automations', authenticate, (req, res) => res.json(getAutomations()));

app.post('/api/automations', authenticate, (req, res) => {
    const { command, script, type, response, requiresConfirmation, requires2FA } = req.body;
    let autos = getAutomations();
    autos.push({ 
        id: Date.now(), 
        command: command.startsWith('/') ? command : `/${command}`, 
        type: type || 'script',
        script,
        response,
        enabled: true,
        requiresConfirmation: !!requiresConfirmation,
        requires2FA: !!requires2FA
    });
    saveAutomations(autos);
    res.json({ success: true });
});

app.put('/api/automations/:id', authenticate, (req, res) => {
    const id = parseInt(req.params.id);
    let autos = getAutomations();
    const auto = autos.find(a => a.id === id);
    if (auto) {
        if (req.body.enabled !== undefined) auto.enabled = req.body.enabled;
        if (req.body.requiresConfirmation !== undefined) auto.requiresConfirmation = req.body.requiresConfirmation;
        if (req.body.requires2FA !== undefined) auto.requires2FA = req.body.requires2FA;
        saveAutomations(autos);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: "Not found" });
    }
});

app.delete('/api/automations/:id', authenticate, (req, res) => {
    const id = parseInt(req.params.id);
    saveAutomations(getAutomations().filter(a => a.id !== id));
    res.json({ success: true });
});

app.get('/api/keyboard', authenticate, (req, res) => res.json(getKeyboard()));

app.post('/api/keyboard', authenticate, (req, res) => {
    const { keyboard } = req.body;
    saveKeyboard({ keyboard: keyboard || [] });
    res.json({ success: true });
});

app.get('/api/history', authenticate, (req, res) => res.json(getHistory()));

app.delete('/api/history', authenticate, (req, res) => {
    try {
        fs.writeFileSync(HISTORY_FILE, JSON.stringify({ history: [] }, null, 2));
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: "Failed to clear history" });
    }
});

// --- Static File Serving (Production) ---
app.use(express.static(CLIENT_BUILD_DIR));

app.get(/.*/, (req, res) => {
    if (fs.existsSync(path.join(CLIENT_BUILD_DIR, 'index.html'))) {
        res.sendFile(path.join(CLIENT_BUILD_DIR, 'index.html'));
    } else {
        res.status(404).send("Client build not found. Run ./start.sh --build");
    }
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
