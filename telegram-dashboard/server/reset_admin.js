const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const ENV_FILE = path.join(__dirname, '../../.env');

console.log("--- Telegram Dashboard Reset Tool ---");

// 1. Delete settings.json to force re-setup
if (fs.existsSync(SETTINGS_FILE)) {
    fs.unlinkSync(SETTINGS_FILE);
    console.log("✅ deleted settings.json (Admin password reset)");
} else {
    console.log("ℹ️ settings.json not found (already clean)");
}

// 2. Read .env to print Token
let token = "";
if (fs.existsSync(ENV_FILE)) {
    const envContent = fs.readFileSync(ENV_FILE, 'utf8');
    const tokenMatch = envContent.match(/TELEGRAM_BOT_TOKEN=(.*)/);
    if (tokenMatch) {
        token = tokenMatch[1].trim();
        console.log(`
🔑 Found existing Bot Token in .env: ${token}`);
        console.log("👉 Copy this token, you will need it for the Setup Wizard.");
    }
}

console.log("\n✅ Reset Complete.");
console.log("Please restart the server: ./start.sh --stop-server && ./start.sh --start-server");
console.log("Then go to the dashboard URL to create a new password.");

