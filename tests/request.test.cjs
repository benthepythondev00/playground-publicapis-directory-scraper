const test = require('node:test');
const assert = require('node:assert/strict');
const {requestFor, inspect, classify} = require('../request.js');
const schema = require('../schema/input.json');
const sample = require('../examples/animals.json');
const snapshot = require('../schema/snapshot.json');
const prepare = body => requestFor(body, schema, snapshot);

test('actor defaults and charge per input URL at 1024 MB', () => {
  assert.deepEqual(prepare({}).body, {maxResults:10, searchUrls:['https://publicapis.dev/']});
  assert.equal(prepare({}).cap,'0.02005');
  assert.equal(prepare({maxResults:1}).cap,'0.00205');
  const r = prepare({searchUrls:[sample.source,'https://publicapis.dev/'],maxResults:1000});
  assert.equal(r.cap,'4.00005');
  assert.equal(r.units,2000);
  assert.match(r.url,/memory=1024&maxTotalChargeUsd=4.00005$/);
});

test('reject invalid limits, duplicates, unsafe URLs and extra fields', () => {
  for (const n of [0,-1,'1',1001,null,NaN,1.1,true]) assert.throws(()=>prepare({maxResults:n}));
  for (const searchUrls of [null,[],[sample.source,sample.source],['https://publicapis.dev.evil/'],
    [sample.source+'?key=x'],[sample.source+'\nJSON'],['https://publicapis.dev/$(id)'],[{}]])
    assert.throws(()=>prepare({searchUrls}));
  assert.throws(()=>prepare({maxResult:1}));
});

test('resource filtering keeps raw fields and excludes off-site imitations', () => {
  const result = inspect(sample.rows);
  assert.equal(sample.kinds.indexOf('resource')+1,59);
  assert.equal(sample.kinds.filter(k=>k==='resource').length,19);
  assert.deepEqual(result.resources,sample.rows.slice(1));
  assert.deepEqual(inspect([]).resources,[]);
  for (const url of ['https://publicapis.dev.evil/resource/a','https://publicapis.dev/resource/',
    'https://x@publicapis.dev/resource/demo','javascript:alert(1)','broken']) assert.equal(classify(url),'other');
  for (const bad of [null,{},[{}],[{source:'another',url:'a'}]]) assert.throws(()=>inspect(bad));
});
