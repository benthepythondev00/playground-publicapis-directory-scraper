'use strict';
const $ = id => document.getElementById(id);
const json = value => JSON.stringify(value, null, 2);
const node = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
function download(name, text) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], {type:'application/octet-stream'}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

let format = 'input.json', files, active = data.sample;
function renderSample() {
  const demo = active === data.sample;
  const {kinds,rows} = active;
  $('sampleTitle').textContent = demo ? 'Animals directory' : 'Your dataset';
  $('source').textContent = demo ? 'publicapis.dev sample from ' + active.date
    : 'Local file. Counts follow file order. The request settings stay separate.';
  const first = kinds.indexOf('resource') + 1;
  $('legend').replaceChildren();
  for (const [type,label] of [['resource','resources'],['category','categories'],['other','other']]) {
    const item = node('span', kinds.filter(k=>k===type).length + ' ' + label);
    item.prepend(Object.assign(document.createElement('i'), {className:type}));
    $('legend').append(item);
  }
  $('map').replaceChildren();
  // Show the opening rows at the same scale even for large exports.
  kinds.slice(0,93).forEach(kind => $('map').append(Object.assign(document.createElement('i'), {className:kind})));
  $('finding').textContent = (first ? 'The first /resource/ link is row ' + first + ' of ' + kinds.length + '. '
    : 'No /resource/ links in ' + kinds.length + ' rows. ') +
    (demo ? 'The default 10 rows would miss every API listing here.' :
      kinds.length > 93 ? 'The map shows the first 93 rows. Counts cover the full file.' : '');
  $('row').replaceChildren();
  rows.slice(0,1000).forEach((row,i) => {
    const label = (demo ? row.index : i+1) + '  /  ' + (row.url.split('/')[4] || row.url).slice(0,55);
    $('row').add(new Option(label,String(i)));
  });
  $('row').disabled = !rows.length;
  if (rows.length) $('row').selectedIndex = Math.max(0,rows.slice(0,1000).findIndex(r=>classify(r.url)==='resource'));
  $('row').onchange = () => $('record').textContent = rows.length ? json(rows[$('row').selectedIndex]) : '[]';
  $('row').onchange();
  $('note').textContent = demo ? 'Six example rows omit the long description. Open an Apify JSON export to save every resource row from your file.'
    : (rows.length > 1000 ? 'Inspect the first 1,000 rows. ' : '') + 'Export keeps every publicapis.dev/resource/ row with all fields. Your file stays here.';
  $('reset').hidden = demo;
  $('export').disabled = !first;
  $('export').textContent = demo ? 'Save 5 sample resources' : 'Save ' + active.resources.length + ' resource rows';
}
$('load').onclick = () => $('file').click();
$('file').onchange = async () => {
  const file = $('file').files[0];
  if (!file) return;
  $('file').value = '';
  $('fileError').textContent = '';
  try {
    if (file.size > 10*1024*1024) throw Error('Open a JSON export of 10 MiB or less.');
    const next = inspect(JSON.parse(await file.text()));
    active = next;
    renderSample();
  } catch (e) {
    $('fileError').textContent = e instanceof SyntaxError ? 'Invalid JSON. Export a JSON array from Apify.' : e.message;
  }
};
$('export').onclick = () => download('resources.json', json(active.rows.filter(r=>classify(r.url)==='resource')));
$('reset').onclick = () => {active=data.sample; $('fileError').textContent=''; renderSample();};

function update() {
  $('message').textContent = '';
  $('price').className = '';
  try {
    const req = requestFor({searchUrls:$('urls').value.split('\n').map(s=>s.trim()).filter(Boolean),
      maxResults:$('limit').valueAsNumber}, data.input, data.snapshot);
    files = samples(req, data.template);
    $('price').replaceChildren(node('b','$'+req.cap), ' limit for up to ' + req.units + ' rows on Free');
  } catch (e) {
    files = null;
    $('price').className = 'error';
    $('price').textContent = e.message;
  }
  $('save').disabled = $('copy').disabled = !files;
  $('code').textContent = files ? files[format] : 'Fix the input to generate code.';
  $('code').scrollTop = 0;
  for (const button of document.querySelectorAll('[data-file]')) {
    const selected = format === button.dataset.file;
    button.setAttribute('aria-pressed',String(selected));
    if (selected) $('copy').textContent = 'Copy ' + button.textContent;
  }
  $('save').textContent = 'Save ' + format;
  $('hint').textContent = {
    'input.json':'Paste into Apify’s JSON input editor. The charge limit applies to the Python and cURL requests only.',
    'directory.py':'Python 3 previews the request by default. Set APIFY_TOKEN locally and pass --run to start a paid run.',
    'directory.sh':'Running this Bash script with APIFY_TOKEN set starts a paid run immediately.'
  }[format];
}
$('urls').value = data.sample.source;
$('limit').value = 80;
for (const id of ['urls','limit']) $(id).oninput = update;
for (const tab of document.querySelectorAll('[data-file]')) tab.onclick = () => {format=tab.dataset.file;update();};
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(files[format]);
    $('message').textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('code'));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    $('message').textContent = 'Selected. Use your copy shortcut.';
  }
};
$('save').onclick = () => download(format,files[format]);
for (const [key,label] of [['input','Input fields · searchUrls and maxResults'],['dataset','Dataset view · 7 columns'],['output','Output · results link']]) {
  const group = document.createElement('details');
  const save = node('button','Save ' + key + '.json');
  save.onclick = () => download(key+'.json',json(data[key]));
  group.dataset.key = key;
  group.append(node('summary',label),node('pre',json(data[key])),save);
  $('schemas').append(group);
}
renderSample();
update();

$('field').oninput = () => {
  const term = $('field').value.trim().toLowerCase();
  let total = 0;
  for (const group of $('schemas').children) {
    const key = group.dataset.key;
    const fields = key === 'dataset' ? data.dataset.views.overview.display.properties : data[key].properties;
    const hits = Object.entries(fields).filter(([name]) => name.toLowerCase().includes(term));
    group.hidden = !hits.length;
    group.open = !!term && !!hits.length;
    group.querySelector('pre').textContent = json(term ? Object.fromEntries(hits) : data[key]);
    total += hits.length;
  }
  $('matches').textContent = !term ? '' : total ? total + ' matching field' + (total === 1 ? '' : 's') + '. Save downloads the full schema.' : 'No field found. Try title or maxResults.';
};
