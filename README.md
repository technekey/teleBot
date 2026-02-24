# 🤖 TeleBot Dashboard & Automation System

A professional, full-stack Telegram Bot management system featuring a real-time dashboard, subscriber management, broadcast capabilities, and secure home automation triggering.

![Dashboard Preview](https://via.placeholder.com/800x400?text=TeleBot+Dashboard+Preview)

## ✨ Features

*   **Real-time Dashboard**: Monitor bot status and subscriber counts.
*   **Subscriber Management**: 
    *   Approve or deny subscription requests.
    *   Manage user roles (**Admin** vs **User**).
    *   Ban/Unban users.
*   **Broadcast System**: Send rich-text alerts to all active subscribers instantly.
*   **Home Automation**: 
    *   Trigger local shell scripts via Telegram commands (e.g., `/lighton`).
    *   **Secure Execution**: Restrict commands to Admins only.
    *   Live feedback: Bot acknowledges command and replies with the script's output.
*   **Activity History**: Full audit log of incoming messages, triggered automations, and errors.
*   **Secure**: JWT Authentication, Password Hashing (Bcrypt), and Role-Based Access Control (RBAC).

## 🚀 Getting Started

### Prerequisites
*   **Node.js** (v18 or higher)
*   **npm** (usually comes with Node.js)
*   A **Telegram Bot Token** (Get one from [@BotFather](https://t.me/BotFather))

### Installation

1.  **Clone/Navigate** to the project directory:
    ```bash
    cd ~/telegram
    ```

2.  **Build the Project**:
    This installs dependencies for both Server and Client and builds the frontend.
    ```bash
    ./start.sh --build
    ```

### ▶️ Running the Application

Use the provided `start.sh` script to manage the application lifecycle.

**Start Server & Client:**
```bash
./start.sh --start-server
```
*   **Dashboard**: `http://<YOUR_IP>:5173`
*   **API**: `http://<YOUR_IP>:5000`

**Stop Application:**
```bash
./start.sh --stop-server
```

**Reset Configuration (Emergency):**
If you forget your password or need to re-run the setup wizard:
```bash
./start.sh --reset
```

---

## 🛠️ Configuration & Setup

### 1. First-Time Setup
When you first access the dashboard, you will be redirected to the **Setup Wizard**.
1.  **Admin Password**: Create a strong password for the dashboard.
2.  **Bot Token**: Paste your Telegram Bot Token.
3.  **Your Chat ID** (Optional): Enter your Telegram User ID (get it from `@userinfobot`) to automatically subscribe yourself as an **Admin**.

### 2. General Settings
Go to the **Settings** page to:
*   Update the **Greeting Message** (sent when users type `/start`).
*   Change the Bot Token.
*   Change your Admin Password.
*   **Security**: Toggle **"Restrict Automations to Admins"** to prevent regular users from triggering scripts.

---

## 📖 Usage Guide

### 👥 Subscriber Management
Users subscribe by sending `/subscribe` to your bot.
*   **Pending**: New users appear here. Click **Approve (✓)** to grant access or **Deny (X)** to ban.
*   **Active**: Approved users. You can **Promote to Admin** (Shield Icon) or **Ban** them.
*   **Roles**:
    *   **User**: Can receive broadcasts. Cannot run automations (if restricted).
    *   **Admin**: Can receive broadcasts and execute all automation commands.

### 📢 Broadcasting
1.  Go to **Broadcast**.
2.  Type your message.
3.  Click **Send**.
4.  All *Active* subscribers will receive the message immediately.

### ⚡ Home Automation
Trigger local scripts on your server via Telegram commands.

1.  Go to **Automation**.
2.  Click **Add New Command**.
3.  **Command**: The Telegram trigger (e.g., `/reboot`).
4.  **Script Path**: Absolute path to the executable file (e.g., `/home/user/scripts/reboot_router.sh`).
    *   *Note: Ensure the script is executable (`chmod +x script.sh`).*
5.  **Test**: Send `/reboot` to your bot. It will reply with the script's output.

**Security Note**: If "Restrict Automations to Admins" is ON in Settings, regular users attempting commands will be denied.

### 📜 History
View the **History** tab for a real-time log of:
*   Incoming messages from subscribers.
*   Automation triggers (who ran what, and the result).
*   System errors.

---

## 🔧 Technical Details

### Architecture
*   **Frontend**: React (Vite) + Tailwind CSS v4 + Lucide Icons.
*   **Backend**: Node.js (Express) + `node-telegram-bot-api`.
*   **Data Storage**: JSON-based flat files in `telegram-dashboard/data/` (No database required).

### Directory Structure
```
telegram/
├── start.sh                # Main control script
└── telegram-dashboard/
    ├── client/             # React Frontend
    ├── server/             # Node.js Backend
    └── data/               # Persistent Data (settings, users, logs)
```

### Troubleshooting

**"Network Error" or "404 Not Found" on Dashboard**
*   Ensure the server is running: `./start.sh --start-server`.
*   Check logs: `tail -f telegram-dashboard/server/server.log`.

**Bot not replying**
*   Check if the token is valid in **Settings**.
*   Ensure no other bot instances are running (restart the server to kill zombies).

**"Script not found" error**
*   Ensure the path in Automation settings is **Absolute** (e.g., `/home/user/test.sh`, not `./test.sh`).
*   Ensure the file has execute permissions: `chmod +x <filename>`.

---

**Enjoy your TeleBot Dashboard!** 🚀
