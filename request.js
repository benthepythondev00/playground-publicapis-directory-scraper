'use strict';

function directoryURL(value) {
  // Restrict this helper to public directory pages. Never put pasted credentials in a snippet.
  if (typeof value !== 'string' || !/^https:\/\/publicapis\.dev\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]*$/i.test(value)
      || /[\s\x00-\x1f]/.test(value)) throw Error('Use https://publicapis.dev/ or a directory path without query parameters.');
  return new URL(value).href;
}

function requestFor(input, schema, snapshot) {
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      Object.keys(input).some(k => !Object.hasOwn(schema.properties, k)))
    throw Error('Use an object with searchUrls and maxResults.');
  const fields = schema.properties;
  const urls = Object.hasOwn(input, 'searchUrls') ? input.searchUrls : fields.searchUrls.default;
  if (!Array.isArray(urls) || !urls.length) throw Error('Enter one directory URL per line.');
  const searchUrls = urls.map(directoryURL);
  if (new Set(searchUrls).size !== searchUrls.length) throw Error('Remove the duplicate URL to avoid paying twice.');
  const n = Object.hasOwn(input, 'maxResults') ? input.maxResults : fields.maxResults.default;
  if (!Number.isInteger(n) || n < fields.maxResults.minimum || n > fields.maxResults.maximum)
    throw Error('Use a whole number from 1 to 1,000 per URL.');
  const pricing = snapshot.pricing;
  const units = n * searchUrls.length;
  const cap = ((Math.round(pricing['apify-actor-start'].FREE * 1e5) * Math.ceil(snapshot.memory/1024)
    + units * Math.round(pricing['apify-default-dataset-item'].FREE * 1e5)) / 1e5).toFixed(5);
  const url = 'https://api.apify.com/v2/acts/' + snapshot.actor.replace('/', '~')
    + '/run-sync-get-dataset-items?memory=' + snapshot.memory + '&maxTotalChargeUsd=' + cap;
  return {body:{searchUrls, maxResults:n}, units, url, cap};
}

function samples(req, template) {
  const body = JSON.stringify(req.body, null, 2);
  return {
    'input.json': body + '\n',
    'directory.py': template.replace('__URL__', req.url).replace('__BODY__', body),
    'directory.sh': [
      '#!/usr/bin/env bash', 'set -eu', ': "${APIFY_TOKEN:?Set APIFY_TOKEN first}"',
      "curl --fail-with-body --silent --show-error --max-time 320 \\",
      "  '" + req.url + "' \\",
      '  -H "Authorization: Bearer $APIFY_TOKEN" \\',
      "  -H 'Content-Type: application/json' \\",
      "  --data-binary @- <<'JSON'", body, 'JSON', ''
    ].join('\n')
  };
}

function classify(value) {
  try {
    const u = new URL(value);
    if (u.origin === 'https://publicapis.dev' && !u.username && !u.password) {
      if (/^\/resource\/[^/]+/.test(u.pathname)) return 'resource';
      if (/^\/category\/[^/]+/.test(u.pathname)) return 'category';
    }
  } catch { /* Missing and invalid links are counted as other. */ }
  return 'other';
}

function inspect(rows) {
  if (!Array.isArray(rows) || rows.some(r => !r || typeof r.url !== 'string' ||
      (r.source && r.source !== 'publicapis-directory-scraper')))
    throw Error('Choose a JSON array with a url string on each directory row.');
  const kinds = rows.map(r => classify(r.url));
  return {kinds, rows, resources:rows.filter((r,i) => kinds[i] === 'resource')};
}

if (typeof module !== 'undefined') module.exports = {requestFor, samples, inspect, classify};
