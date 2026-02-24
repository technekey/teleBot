import os
import time
import json
import requests
import signal
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
SUBSCRIBERS_FILE = "subscribers.json"
BASE_URL = f"https://api.telegram.org/bot{BOT_TOKEN}"

def load_subscribers():
    if not os.path.exists(SUBSCRIBERS_FILE):
        return set()
    try:
        with open(SUBSCRIBERS_FILE, 'r') as f:
            data = json.load(f)
            return set(data.get("subscribers", []))
    except json.JSONDecodeError:
        return set()

def save_subscribers(subscribers):
    with open(SUBSCRIBERS_FILE, 'w') as f:
        json.dump({"subscribers": list(subscribers)}, f, indent=4)

def send_message(chat_id, text):
    url = f"{BASE_URL}/sendMessage"
    payload = {"chat_id": chat_id, "text": text}
    try:
        requests.post(url, json=payload)
    except Exception as e:
        print(f"Error sending message to {chat_id}: {e}")

def handle_updates(updates):
    subscribers = load_subscribers()
    modified = False

    for update in updates:
        # We only care about text messages
        if "message" not in update or "text" not in update["message"]:
            continue
        
        message = update["message"]
        chat_id = message["chat"]["id"]
        text = message["text"].strip()
        user_name = message["from"].get("first_name", "User")

        print(f"Received message: '{text}' from {user_name} ({chat_id})")

        if text == "/start":
            send_message(chat_id, f"Hello {user_name}! 👋\nUse /subscribe to get alerts.\nUse /unsubscribe to stop alerts.")
        
        elif text == "/subscribe":
            if chat_id not in subscribers:
                subscribers.add(chat_id)
                modified = True
                send_message(chat_id, "✅ You have been subscribed to alerts!")
                print(f"Added subscriber: {chat_id}")
            else:
                send_message(chat_id, "ℹ️ You are already subscribed.")
        
        elif text == "/unsubscribe":
            if chat_id in subscribers:
                subscribers.remove(chat_id)
                modified = True
                send_message(chat_id, "❌ You have been unsubscribed.")
                print(f"Removed subscriber: {chat_id}")
            else:
                send_message(chat_id, "ℹ️ You are not subscribed.")

        else:
             send_message(chat_id, "Unknown command. Try /start, /subscribe, or /unsubscribe.")

    if modified:
        save_subscribers(subscribers)

def main():
    print("🤖 Bot Manager started. Polling for updates...")
    offset = 0
    
    # Handle graceful exit
    def signal_handler(sig, frame):
        print("\nStopping bot...")
        sys.exit(0)
    signal.signal(signal.SIGINT, signal_handler)

    while True:
        try:
            # Long polling: wait up to 60 seconds for new messages
            url = f"{BASE_URL}/getUpdates?offset={offset + 1}&timeout=60"
            response = requests.get(url, timeout=70)
            data = response.json()

            if data.get("ok"):
                updates = data.get("result", [])
                if updates:
                    handle_updates(updates)
                    # Update offset to acknowledge processing
                    offset = updates[-1]["update_id"]
            else:
                print(f"Error in response: {data}")
                time.sleep(5)

        except requests.exceptions.RequestException as e:
            print(f"Network error: {e}")
            time.sleep(5)
        except Exception as e:
            print(f"Unexpected error: {e}")
            time.sleep(5)

if __name__ == "__main__":
    main()
