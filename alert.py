import os
import sys
import requests
import json
import time
import logging
import argparse
from pathlib import Path
from dotenv import load_dotenv
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)

class TelegramAlerter:
    def __init__(self, env_path=None, subscribers_file=None):
        # 1. Logic to find the .env file
        if env_path and os.path.exists(env_path):
            load_dotenv(env_path)
            logging.info(f"Loaded config from: {env_path}")
        else:
            # Fallback: look for .env in the same directory as the script
            script_dir = Path(__file__).parent.absolute()
            fallback_env = script_dir / ".env"
            if fallback_env.exists():
                load_dotenv(fallback_env)
            else:
                logging.warning("No .env file found. Ensure variables are set in environment.")

        self.token = os.getenv("TELEGRAM_BOT_TOKEN")
        
        # 2. Logic to find subscribers.json
        if subscribers_file:
            self.subscribers_file = subscribers_file
        else:
            # Default to subscribers.json in the script's directory
            self.subscribers_file = Path(__file__).parent.absolute() / "subscribers.json"
            
        self.session = self._cpu_friendly_session()
        
    def _cpu_friendly_session(self):
        session = requests.Session()
        retry_strategy = Retry(
            total=3,
            backoff_factor=1,
            status_forcelist=[429, 500, 502, 503, 504]
        )
        adapter = HTTPAdapter(max_retries=retry_strategy)
        session.mount("https://", adapter)
        return session

    def get_subscribers(self):
        subscribers = []
        if os.path.exists(self.subscribers_file):
            try:
                with open(self.subscribers_file, "r") as f:
                    subscribers = json.load(f).get("subscribers", [])
            except (json.JSONDecodeError, IOError) as e:
                logging.error(f"File error reading {self.subscribers_file}: {e}")

        if not subscribers:
            env_id = os.getenv("TELEGRAM_CHAT_ID")
            if env_id:
                subscribers = [env_id]
        return subscribers

    def send_alert(self, message, parse_mode="HTML"):
        if not self.token:
            logging.error("TELEGRAM_BOT_TOKEN missing!")
            return False

        subscribers = self.get_subscribers()
        if not subscribers:
            logging.error("No recipients found.")
            return False

        url = f"https://api.telegram.org/bot{self.token}/sendMessage"
        success_count = 0

        for chat_id in subscribers:
            payload = {
                "chat_id": chat_id,
                "text": message,
                "parse_mode": parse_mode,
                "disable_web_page_preview": True
            }

            try:
                response = self.session.post(url, json=payload, timeout=10)
                response.raise_for_status()
                success_count += 1
            except Exception as e:
                logging.error(f"Failed to reach {chat_id}: {e}")

        return success_count > 0

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Send a flexible Telegram alert.")
    
    # Message argument
    parser.add_argument("--message", "-m", type=str, help="The message to send.")
    
    # Flexible path arguments
    parser.add_argument("--env-file", "-e", type=str, help="Path to your .env file.")
    parser.add_argument("--subscribers", "-s", type=str, help="Path to subscribers.json.")

    args = parser.parse_args()

    # Initialize with the provided paths
    alerter = TelegramAlerter(env_path=args.env_file, subscribers_file=args.subscribers)

    # Message logic
    final_message = args.message if args.message else f"<b>🔔 Heartbeat</b>\nTime: <code>{time.strftime('%H:%M:%S')}</code>"

    alerter.send_alert(final_message)
