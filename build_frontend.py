import argparse
import json
import os
from pathlib import Path
import shutil
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
OUTPUT_DIR = ROOT / "public"


def api_base_url():
    value = os.environ.get("TABLEMATES_API_URL", "").strip().rstrip("/")
    if not value:
        return ""
    if "://" not in value:
        value = f"https://{value}"
    try:
        parsed_url = urlsplit(value)
        hostname = parsed_url.hostname
        parsed_url.port
    except ValueError as error:
        raise ValueError("TABLEMATES_API_URL must be a valid HTTPS origin.") from error
    if (
        not hostname
        or parsed_url.username
        or parsed_url.password
        or parsed_url.path not in ("", "/")
        or parsed_url.query
        or parsed_url.fragment
        or parsed_url.scheme not in ("https", "http")
        or (parsed_url.scheme == "http" and hostname not in ("127.0.0.1", "localhost", "::1"))
    ):
        raise ValueError("TABLEMATES_API_URL must be a valid HTTPS origin.")
    return f"{parsed_url.scheme}://{parsed_url.netloc}"


def main(require_api_url=False):
    base_url = api_base_url()
    if require_api_url and not base_url:
        raise ValueError("TABLEMATES_API_URL is required for the Render Static Site build.")
    OUTPUT_DIR.mkdir(exist_ok=True)
    for filename in (
        "index.html",
        "styles.css",
        "app.js",
        "signup.html",
        "login.html",
        "account.html",
        "auth-demo.css",
        "auth-demo.js",
    ):
        shutil.copy2(ROOT / filename, OUTPUT_DIR / filename)
    shutil.copytree(ROOT / "video", OUTPUT_DIR / "video", dirs_exist_ok=True)
    (OUTPUT_DIR / "config.js").write_text(
        f"window.TABLEMATES_API_URL = {json.dumps(base_url)};\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--require-api-url", action="store_true")
    main(require_api_url=parser.parse_args().require_api_url)
