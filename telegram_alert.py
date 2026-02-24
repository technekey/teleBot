import os
import sys
import requests
import argparse
import json
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

def send_telegram_alert(message):
    """
    Sends a message to all subscribed Telegram chats.
    """
    bot_token = os.getenv("TELEGRAM_BOT_TOKEN")
    
    # Load subscribers from JSON file
    subscribers_file = "subscribers.json"
    subscribers = []
    
    if os.path.exists(subscribers_file):
        try:
            with open(subscribers_file, "r") as f:
                data = json.load(f)
                subscribers = data.get("subscribers", [])
        except json.JSONDecodeError:
            print("Error: subscribers.json is corrupted.")
    
    # Fallback to .env if no subscribers file or list is empty
    if not subscribers:
        env_chat_id = os.getenv("TELEGRAM_CHAT_ID")
        if env_chat_id:
            subscribers = [env_chat_id]
            print("Warning: Using fallback ID from .env.")

    if not bot_token:
        print("Error: TELEGRAM_BOT_TOKEN not found in environment variables.")
        return False
        
    if not subscribers:
        print("Error: No subscribers found in subscribers.json or .env.")
        return False

    url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
    
    success_count = 0
    for chat_id in subscribers:
        payload = {
            "chat_id": chat_id,
            "text": message
        }

        try:
            response = requests.post(url, json=payload)
            response.raise_for_status()
            success_count += 1
        except requests.exceptions.RequestException as e:
            print(f"Failed to send alert to {chat_id}: {e}")

    if success_count > 0:
        print(f"Alert sent successfully to {success_count} subscriber(s)!")
        sys.stdout.flush()
        return True
    else:
        print("Failed to send alert to any subscribers.")
        return False

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Send a Telegram alert.")
    parser.add_argument("--message", "-m", type=str,
                        help="The message to send as an alert.",
                        default="⚠️ This is a test alert from your Python script.")
    args = parser.parse_args()

    send_telegram_alert(args.message)