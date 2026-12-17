from getpass import getpass
from pathlib import Path

from dotenv import set_key


def configure(path):
    if not path.is_file():
        raise SystemExit("Missing project .env file.")
    key = getpass("Paste your Gemini API key (hidden), then press Enter: ").strip()
    if len(key) < 20 or any(c.isspace() for c in key) or not key.isprintable():
        raise SystemExit("Invalid input. No changes made.")
    set_key(str(path), "GEMINI_API_KEY", key)
    print("Saved to the local .env file. Starting CreatorFlow...")


if __name__ == "__main__":
    configure(Path(__file__).resolve().parents[1] / ".env")
