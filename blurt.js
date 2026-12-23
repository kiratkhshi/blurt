'use strict';

const example = `The Moon is Earth’s only natural satellite. It orbits Earth every 27.3 days at an average distance of 384,400 km.

The Moon’s gravity causes ocean tides. It has no light of its own and reflects sunlight from the Sun.`;
const demoAnswer = `The Moon is a natural satellite of Earth. It orbits Earth every 27.3 days.

The Moon’s gravity causes ocean tides. It has no light and reflects sunlight.`;

const $ = selector => document.querySelector(selector);
const notes = $('#notes'), answer = $('#answer'), dialog = $('dialog');
const stopWords = new Set(('a an the of in at on it its is be am are was were to this these that those i you he she we they his her their our my your me him them us and or as for by from into over about under between through with but so has have had do does did been being would should will can could may might must shall than then there here where who what when which why how if up out also every each own').split(' '));

// Offsets let us highlight the original text, including punctuation and spaces.
function tokens(text) {
  const pattern = /[−-]?\d+(?:,\d{3})*(?:\.\d+)?|[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
  const result = [];
  for (const match of text.matchAll(pattern)) {
    const word = match[0];
    let key = word.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/'s$/, '');
    if (/\d/.test(key)) {
      key = key.replace(/,/g, '').replace('−', '-');
      if (key.startsWith('-') && /[\p{L}\d]/u.test(text[match.index-1] || '')) key = key.slice(1);
    }
    if (!stopWords.has(key)) result.push({ key, word, start: match.index });
  }
  return result;
}

function compare(source, response) {
  const recalled = new Set(tokens(response).map(t => t.key));
  const terms = tokens(source);
  const all = new Set(), missing = new Set();
  for (const t of terms) {
    all.add(t.key);
    t.hit = recalled.has(t.key);
    if (!t.hit) missing.add(t.key);
  }
  return { terms, total: all.size, hits: all.size - missing.size };
}

function node(tag, text, style) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (style) el.className = style;
  return el;
}

function highlight(target, source, terms, missedOnly = false) {
  let pos = 0;
  const fragment = document.createDocumentFragment();
  for (const t of terms) {
    if (missedOnly && t.hit) continue;
    fragment.append(source.slice(pos, t.start), node('span', t.word, t.hit ? 'hit' : 'miss'));
    pos = t.start + t.word.length;
  }
  fragment.append(source.slice(pos));
  target.replaceChildren(fragment);
}

function showNotes(result) {
  const {source, response} = result;
  const {terms} = compare(source, response);
  highlight($('#marked'), source, terms);
  $('#response').textContent = response.trim() || 'No answer entered.';
  $('details').open = false;
  const missed = $('#missed');
  missed.replaceChildren();
  const recalledKeys = new Set(terms.filter(t => t.hit).map(t => t.key));
  const facts = source.split(/\n+|(?<=[!?;。！？])\s*|(?<=\.)(?!\d)\s*/u);
  for (const sentence of facts) {
    const fact = sentence.trim();
    const parts = tokens(fact);
    if (!parts.some(t => !recalledKeys.has(t.key))) continue;
    for (const t of parts) t.hit = recalledKeys.has(t.key);
    const li = node('li');
    highlight(li, fact, parts, true);
    missed.append(li);
  }
  const count = missed.children.length;
  $('#missed-title').textContent = count ? `Missed facts (${count})` : 'You recalled every keyword.';
  $('#retry-missed').hidden = !count;
}

let noticeTimeout;
function notify(text) {
  clearTimeout(noticeTimeout);
  $('#notice').textContent = text;
  noticeTimeout = setTimeout(() => $('#notice').textContent = '', 3000);
}

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('blurt.' + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem('blurt.' + key, JSON.stringify(value)); }
  catch { $('#privacy').textContent = 'Storage unavailable. Changes are temporary.'; }
}

function historyEntries() {
  const items = read('history', []);
  return Array.isArray(items) ? items.filter(r => r && typeof r.source === 'string' &&
    typeof r.response === 'string' && r.total > 0 && r.hits >= 0 && r.hits <= r.total) : [];
}
let records = historyEntries();
let demo = new URLSearchParams(location.search).get('demo') === '1' && !location.hash;
let active = false, current = null, interval, demoTimeout, deadline, limit;
const draft = read('draft', example);
notes.value = demo || typeof draft !== 'string' || !draft.trim() ? example : draft;
const initialTime = read('seconds', 180);
for (const radio of document.querySelectorAll('[name=time]')) {
  if (+radio.value === initialTime) radio.checked = true;
  radio.onchange = () => save('seconds', +radio.value);
}
const selectedTime = () => +$('[name=time]:checked').value;
const time = seconds => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
const percent = r => Math.round(100 * r.hits / r.total);

function step(n) {
  document.querySelectorAll('ol li').forEach((li, i) => {
    if (i === n) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
    li.classList.toggle('done', i < n);
    li.firstElementChild.textContent = i < n ? '✓' : i + 1;
  });
  $('#study').hidden = n === 2;
  $('#results').hidden = n !== 2;
  $('#history').disabled = n === 1;
  document.body.classList.toggle('recalling', n === 1);
  window.scrollTo(0, 0);
}

function refresh() {
  const field = active ? answer : notes;
  const count = field.value.match(/\S+/g)?.length || 0;
  $('#words').textContent = count.toLocaleString() + (count === 1 ? ' word' : ' words');
  $('#label span').textContent = active ? 'Your recall' : notes.value === example ? 'Example notes' : 'Your notes';
  $('#clear').hidden = active || !notes.value;
  $('#example').hidden = active || !!notes.value;
}
function expand(open) {
  document.body.classList.toggle('expanded', open);
  $('#enlarge').hidden = open;
  $('#collapse').hidden = !open;
  for (const el of document.querySelectorAll('header, .actions')) el.inert = open;
}
$('#enlarge').onclick = () => {
  expand(true);
  (active ? answer : notes).focus();
};
$('#collapse').onclick = () => {
  expand(false);
  $('#enlarge').focus();
};

function editor(recalling) {
  expand(false);
  clearInterval(interval);
  current = null;
  active = recalling;
  step(active ? 1 : 0);
  notes.hidden = active;
  answer.hidden = !active;
  $('#title').firstChild.data = active ? 'Your turn' : 'Paste your notes';
  $('#subtitle').textContent = active ? 'Type what you remember before time runs out.' : 'Study them now, then type what you remember.';
  $('#label').htmlFor = active ? 'answer' : 'notes';
  $('#label use').setAttribute('href', active ? '#pen' : '#book');
  $('#submit span').textContent = active ? 'See results' : 'Start recall';
  $('#sky').hidden = $('#duration').hidden = active;
  $('#clock').hidden = $('#back').hidden = $('.meter').hidden = !active;
  refresh();
}

function setDraft(text) {
  notes.value = text;
  save('draft', text);
  refresh();
  notes.focus();
}
notes.oninput = () => { save('draft', notes.value); refresh(); };
// A paste into the untouched sample should replace it in one step.
notes.onpaste = () => {
  if (notes.value === example && notes.selectionStart === notes.selectionEnd) notes.select();
};
answer.oninput = refresh;
$('#clear').onclick = () => setDraft('');
$('#example').onclick = () => setDraft(example);
$('#back').onclick = () => { editor(false); notes.focus(); };

function tick() {
  const ms = Math.max(0, deadline - Date.now());
  const remaining = Math.ceil(ms / 1000);
  $('#clock').textContent = time(remaining);
  $('#clock').classList.toggle('urgent', remaining <= 10 && !demo);
  $('.meter div').style.transform = 'scaleX(' + ms / (limit * 1000) + ')';
  if (demo) {
    const progress = Math.min(1, Math.max(0, (9500 - ms) / 8600));
    answer.value = demoAnswer.slice(0, Math.floor(progress * demoAnswer.length));
    answer.scrollTop = answer.scrollHeight;
    refresh();
  }
  if (!remaining) finish();
}
function start() {
  if (!tokens(notes.value).length) {
    notify('Add a fact with at least one keyword or number.');
    notes.focus();
    return;
  }
  answer.value = '';
  editor(true);
  limit = demo ? 10 : selectedTime();
  deadline = Date.now() + limit * 1000;
  tick();
  interval = setInterval(tick, demo ? 40 : 100);
  answer.focus({preventScroll: true});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && active) tick(); });
$('#submit').onclick = () => active ? finish() : start();

function finish() {
  if (!active) return;
  clearInterval(interval);
  expand(false);
  active = false;
  const source = notes.value, response = answer.value;
  const {total, hits} = compare(source, response);
  const seconds = Math.max(1, limit - Math.max(0, Math.floor((deadline - Date.now()) / 1000)));
  const id = demo ? 'demo' : Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
  const result = { id, source, response, hits, total, seconds, date: Date.now() };
  if (!demo) {
    records = [result, ...historyEntries()].slice(0, 20);
    // Bound storage even when studying long documents.
    while (records.length > 1 && JSON.stringify(records).length > 1600000) records.pop();
    save('history', records);
  }
  demo = false;
  display(result);
}

function display(result) {
  current = result;
  const { id, hits, total, seconds, source } = result;
  const hash = `#result=${hits}.${total}.${seconds}.${id}`;
  history.replaceState(null, '', location.pathname + hash);
  step(2);
  $('#score').replaceChildren(node('span', percent(result) + '%'), 'recall');
  $('#stats').textContent = `${hits} of ${total} keywords remembered · ${time(seconds)}`;
  $('#review').hidden = $('#edit').hidden = !source;
  $('#shared').hidden = !!source;
  $('#retry span').textContent = source ? 'Try again' : 'Start your own';
  if (source) showNotes(result);
  $('#score').focus({preventScroll: true});
}

function openHash() {
  const match = /^#result=(\d{1,9})\.(\d{1,9})\.(\d{1,3})\.([a-z0-9]{1,24})$/.exec(location.hash);
  if (!match) return false;
  const [, h, t, s, id] = match;
  const hits = +h, total = +t, seconds = +s;
  if (!total || hits > total || !seconds || seconds > 600) return false;
  const local = id === 'demo' ? {source: example, response: demoAnswer, ...compare(example, demoAnswer), seconds: 10}
    : records.find(r => r.id === id);
  const known = local && local.hits === hits && local.total === total && local.seconds === seconds;
  display({ id, hits, total, seconds, source: known ? local.source : null, response: known ? local.response : null });
  return true;
}
function resetURL() {
  history.replaceState(null, '', location.pathname);
}
function returnToNotes(text) {
  resetURL();
  editor(false);
  if (text) setDraft(text);
}
$('#edit').onclick = () => returnToNotes(current.source);
$('#retry').onclick = () => {
  const source = current.source;
  returnToNotes(source);
  if (source) start();
};
$('#retry-missed').onclick = () => {
  returnToNotes(Array.from($('#missed').children, li => li.textContent).join('\n'));
};

function showDialog(title) {
  $('#dialog-title').textContent = title;
  $('#records').replaceChildren();
  dialog.showModal();
  return $('#records');
}
$('#close-dialog').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog && !dialog.matches(':hover')) dialog.close(); };
$('#history').onclick = () => {
  const list = showDialog('History');
  if (!records.length) {
    list.append(node('p', 'Your last 20 study sessions will appear here. Finish a recall to see your first score.'));
    return;
  }
  const chart = node('div', undefined, 'chart');
  chart.setAttribute('aria-hidden', 'true');
  list.append(chart);
  for (const r of records) {
    const date = new Date(r.date).toLocaleString(undefined, {month:'short', day:'numeric', hour:'numeric', minute:'2-digit'});
    const bar = node('i');
    bar.style.height = percent(r) + '%';
    bar.title = date + ' · ' + percent(r) + '%';
    chart.prepend(bar);
    const btn = node('button');
    const label = node('span', date);
    label.append(node('small', r.source.trim().slice(0,80)));
    btn.append(label, node('strong', percent(r) + '%'));
    btn.onclick = () => { dialog.close(); display(r); };
    list.append(btn);
  }
};

$('#copy').onclick = async () => {
  const url = location.href;
  try {
    await navigator.clipboard.writeText(url);
    notify('Link copied. Your notes stay private.');
  } catch {
    const list = showDialog('Copy result link');
    const field = node('input');
    field.readOnly = true;
    field.value = url;
    field.setAttribute('aria-label', 'Result link');
    list.append(field);
    field.select();
  }
};

function drawCard(result) {
  const canvas = node('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');
  const mint = '#7ce4b1';
  const text = (value, x, y, font, color) => {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(value, x, y);
  };
  ctx.fillStyle = '#0e1012';
  ctx.fillRect(0, 0, 1200, 675);
  ctx.strokeStyle = '#323837';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 1152, 627);
  text('A C T I V E   R E C A L L', 87, 113, 'bold 22px Arial', mint);
  drawSky(ctx, 623, 121, 525);
  text(percent(result)+'%', 74, 359, '226px Georgia,serif', '#f5f5f1');
  text('recall', 88, 444, 'italic 79px Georgia,serif', mint);
  for (let i=0; i<100; i++) {
    ctx.fillStyle = i < percent(result) ? mint : '#ff8989';
    ctx.fillRect(88+i*10.28, 501, 7, 28);
  }
  text(`${result.hits} of ${result.total} keywords  /  ${time(result.seconds)}`, 88, 600, '30px Consolas,monospace', '#c0c5c7');
  ctx.save();
  ctx.translate(987, 569);
  ctx.fillStyle = mint;
  ctx.fill(new Path2D('M1 9 18 1l17 8-17 8zM1 14l17 8 17-8v4l-17 8-17-8zM1 23l17 8 17-8v4l-17 8-17-8z'));
  ctx.restore();
  text('blurt', 1033, 600, 'bold 36px Arial', '#f5f5f1');
  return canvas;
}
$('#save').onclick = () => {
  const link = node('a');
  link.download = 'blurt-' + percent(current) + '.png';
  link.href = drawCard(current).toDataURL('image/png');
  link.click();
};

function stopDemo() {
  if (!demo) return;
  demo = false;
  clearTimeout(demoTimeout);
  resetURL();
}
document.addEventListener('pointerdown', stopDemo);
document.addEventListener('keydown', e => {
  if (e.repeat || dialog.open) return;
  stopDemo();
  if (current) return;
  if (e.key === 'Escape' && document.body.classList.contains('expanded')) {
    $('#collapse').click();
  } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.isComposing) {
    e.preventDefault();
    $('#submit').click();
  }
});
window.addEventListener('hashchange', () => {
  clearTimeout(demoTimeout);
  demo = false;
  dialog.close();
  editor(false);
  openHash();
});
if (!openHash()) {
  refresh();
  if (demo) demoTimeout = setTimeout(start, 3000);
}

