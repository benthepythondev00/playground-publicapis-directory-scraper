"""Preview by default. Pass --run to start one billable Apify run."""
import argparse
import json
import os
import sys
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

URL = "https://api.apify.com/v2/acts/benthepythondev~publicapis-directory-scraper/run-sync-get-dataset-items?memory=1024&maxTotalChargeUsd=0.16005"
BODY = {
  "searchUrls": [
    "https://publicapis.dev/category/animals"
  ],
  "maxResults": 80
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true")
    mode.add_argument("--run", action="store_true")
    if not parser.parse_args().run:
        print(json.dumps({"url": URL, "input": BODY}))
        return
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        parser.error("Set APIFY_TOKEN in your environment.")
    req = Request(URL, data=json.dumps(BODY).encode(),
                  headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"})
    try:
        with urlopen(req, timeout=320) as response:
            rows = json.load(response)
    except (URLError, TimeoutError, ValueError):
        sys.exit("No usable response. Check Apify Console before retrying to avoid duplicate charges.")
    if not rows:
        sys.exit("No rows returned. Check the directory URL and run log.")
    if not isinstance(rows, list) or not all(isinstance(row, dict) and
            row.get("source") == "publicapis-directory-scraper" and row.get("url") for row in rows):
        sys.exit("Unexpected response. Check the dataset in Apify Console.")
    print(json.dumps(rows, indent=2))
    # Local, create-once receipt. No tokens, input URLs, result data or telemetry.
    try:
        with Path(".directory-first-use.json").open("x") as receipt:
            json.dump({"event": "first_nonempty_response", "rows": len(rows)}, receipt)
    except FileExistsError:
        pass
    except OSError:
        print("Could not save local receipt.", file=sys.stderr)


if __name__ == "__main__":
    main()
