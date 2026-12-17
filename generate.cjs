const fs = require('node:fs');
const {requestFor, samples} = require('./request.js');
const req = requestFor({searchUrls:[require('./examples/animals.json').source],maxResults:80},
  require('./schema/input.json'), require('./schema/snapshot.json'));
for (const [file, text] of Object.entries(samples(req, fs.readFileSync('sample.py.in','utf8'))))
  fs.writeFileSync('examples/' + file, text);
