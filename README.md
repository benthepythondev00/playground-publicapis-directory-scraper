# Public APIs Directory Scraper JSON schema explorer

Use this free offline tool to separate API listings from navigation links in a [Public APIs Directory Scraper](https://apify.com/benthepythondev/publicapis-directory-scraper) export. Search the Actor’s input and dataset fields, preview the price limit, and save a Python or cURL request.

**[Download the explorer](https://github.com/benthepythondev00/playground-publicapis-directory-scraper/raw/refs/heads/main/index.html)** and open the saved HTML file in a browser. If GitHub shows the source, choose **Download raw file**. No installation, account or token is needed to explore.

![The Animals sample shows the first resource at row 59 alongside a request for 80 rows](explorer.png)

## Why does the sample request 80 rows?

On 17 December 2026, the Actor’s HTML parser found 93 links on the [Animals directory](https://publicapis.dev/category/animals). Rows 59 through 77 were the 19 resource links. A limit of 10 would have returned navigation and other links. The [sample](examples/animals.json) stores the link types in order and six examples with the long description omitted. This is a local parser observation. The page can change.

1. Choose **Open JSON file** to inspect your own Apify dataset export as a JSON array up to 10 MiB.
2. Check the first resource position and inspect individual rows. The map shows up to 93 links. The selector shows up to 1,000 rows.
3. Save the resource rows. The filter keeps every matching row in file order with its original fields. It recognizes HTTPS links at publicapis.dev under `/resource/` and does not check whether the underlying API works.

## How do I call the Actor?

The [input schema](schema/input.json) accepts `searchUrls` and an integer `maxResults` from 1 to 1,000 **per URL**. Its defaults are the home page and 10. The builder accepts plain publicapis.dev paths without query strings. The sample uses this input.

```json
{
  "searchUrls": ["https://publicapis.dev/category/animals"],
  "maxResults": 80
}
```

With Python 3 installed, download [directory.py](examples/directory.py) or save a customized copy from the explorer. Preview the URL and input without making a request.

```sh
python3 directory.py --dry-run
```

For a **billable** call, set the environment variable `APIFY_TOKEN` through your local secret manager. Run one of the following. Both use the synchronous dataset endpoint. Check your Apify Console before retrying a timeout because the original run can keep running.

```sh
python3 directory.py --run > rows.json
```

Alternatively, save [directory.sh](examples/directory.sh) and run it with Bash and curl 7.76 or later.

```sh
bash directory.sh > rows.json
```

The Python sample writes a local `.directory-first-use.json` once per working directory after a valid nonempty response. It contains only an event name and row count. The explorer and scripts send no analytics. Keep tokens out of files and source control.

## What does a result contain?

The [dataset view](schema/dataset.json) lists `title`, `description`, `url`, `kind`, `source`, `input_url` and `source_url`. Raw rows may also have an `index`. Titles can include adjacent labels and descriptions can include neighboring listings. Use the URL to identify a directory entry. The [output schema](schema/output.json) points to the dataset items through `results`.

## How much does it cost?

At 1,024 MB the [Free plan rates](https://apify.com/benthepythondev/publicapis-directory-scraper/pricing) in the [build 1.0.5 snapshot](schema/snapshot.json) are $0.00005 per start and $0.002 per row. The sample sets `maxTotalChargeUsd=0.16005` for 80 rows. Filtering downloaded rows does not reduce charges. The charge limit is a query parameter in both code samples. When using JSON alone, set a spending limit separately in Apify.

## Development

Python 3.11 and Node.js 20 or newer are sufficient to rebuild and test. Run these from the project directory.

```sh
python3 build.py
python3 -m unittest discover -s tests
node --test tests/request.test.cjs
```

Code is under the [MIT license](LICENSE). IBM Plex is under the [SIL Open Font License](OFL.txt). Source site names and example text belong to their respective owners. Use only public pages you have permission to process. This project is independent of the directory operator.
