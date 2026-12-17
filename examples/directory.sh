#!/usr/bin/env bash
set -eu
: "${APIFY_TOKEN:?Set APIFY_TOKEN first}"
curl --fail-with-body --silent --show-error --max-time 320 \
  'https://api.apify.com/v2/acts/benthepythondev~publicapis-directory-scraper/run-sync-get-dataset-items?memory=1024&maxTotalChargeUsd=0.16005' \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<'JSON'
{
  "searchUrls": [
    "https://publicapis.dev/category/animals"
  ],
  "maxResults": 80
}
JSON
