import io
import json
import os
from pathlib import Path
import runpy
import subprocess
import sys
import tempfile
import unittest
from contextlib import chdir, redirect_stdout
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "examples/directory.py"
INPUT = json.loads((ROOT / "examples/input.json").read_text())
SAMPLE = json.loads((ROOT / "examples/animals.json").read_text())


class Samples(unittest.TestCase):
    def test_preview(self):
        for args in ([], ["--dry-run"]):
            result = json.loads(subprocess.check_output([sys.executable, SCRIPT, *args]))
            self.assertEqual(result["input"], INPUT)
            self.assertIn("memory=1024&maxTotalChargeUsd=0.16005", result["url"])

    def test_receipt_only_once_after_valid_rows(self):
        with tempfile.TemporaryDirectory() as tmp, chdir(tmp), patch.dict(os.environ, APIFY_TOKEN="dummy"), \
                patch.object(sys, "argv", [str(SCRIPT), "--run"]), patch("urllib.request.urlopen") as mock:
            receipt = Path(".directory-first-use.json")
            for bad in ([], [{"url": "unrelated"}], {"error": 1}):
                mock.return_value = io.BytesIO(json.dumps(bad).encode())
                with self.assertRaises(SystemExit):
                    runpy.run_path(str(SCRIPT), run_name="__main__")
                self.assertFalse(receipt.exists())
            for rows in (SAMPLE["rows"], SAMPLE["rows"][:1]):
                mock.return_value = io.BytesIO(json.dumps(rows).encode())
                with redirect_stdout(io.StringIO()) as out:
                    runpy.run_path(str(SCRIPT), run_name="__main__")
                req = mock.call_args.args[0]
                self.assertEqual(req.get_method(), "POST")
                self.assertEqual(json.loads(req.data), INPUT)
                self.assertEqual(req.get_header("Authorization"), "Bearer dummy")
                self.assertEqual(json.loads(out.getvalue()), rows)
                self.assertEqual(json.loads(receipt.read_text()), {"event":"first_nonempty_response", "rows":6})

    def test_curl_request_without_network(self):
        script = (ROOT / "examples/directory.sh").read_text()
        # A shell function replaces curl and checks the actual stdin sent by Bash.
        stub = 'curl() { [[ "$*" == *"maxTotalChargeUsd=0.16005"* ]] && cat; }\n'
        request = subprocess.check_output(["bash", "-c", stub+script], env={"APIFY_TOKEN":"dummy"})
        self.assertEqual(json.loads(request), INPUT)

    def test_schema_and_embedded_assets(self):
        page = (ROOT / "index.html").read_text()
        data = json.loads(page.split('<script type="application/ld+json">')[1].split('</script>')[0])
        self.assertEqual(data["offers"]["price"], "0")
        self.assertIn(data["isBasedOn"], page.split("<body>")[1])
        self.assertNotIn("<script src=", page)
        self.assertIn("data:font/woff2;base64,", page)
        self.assertEqual(len(SAMPLE["kinds"]), 93)
        for row in SAMPLE["rows"]:
            self.assertEqual(row["input_url"], INPUT["searchUrls"][0])
            self.assertIn("/"+SAMPLE["kinds"][row["index"]-1]+"/", row["url"])
