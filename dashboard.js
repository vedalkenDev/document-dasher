const $ = (id) => document.getElementById(id);
const modal = document.querySelector('dialog');
const money = (n) => 'R' + n.toLocaleString('en-US').replaceAll(',', ' ');
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const areas = ['All areas', ...new Set(register.map((r) => r.area))];
const initial = new URLSearchParams(location.search).get('area');
let area = areas.includes(initial) ? initial : areas[0];
const { cases, incoming } = programme;
const labels = {
  payment: 'Overdue invoice',
  document: 'Missing document',
  renewal: 'Review due',
  clear: 'File checked',
};
const key = 'dasher.durban.v3';
let historyLog = JSON.parse(sessionStorage.getItem(key) || '[]');
const actions = {
  correct: 'Corrected the register to match the loan agreement',
  hold: 'Referred to finance',
  payment: 'Recorded payment',
  document: 'Document verified and filed',
  renewal: 'Completed annual review',
};
function records() {
  return register.map((r) => {
    const events = historyLog.filter((e) => e.id === r.id).map((e) => e.action);
    const done = events.includes(r.issue);
    return {
      ...r,
      status: done || !r.issue ? 'clear' : r.issue,
      corrected: events.includes('correct'),
      held: events.includes('hold'),
      paid: r.paid + (events.includes('payment') ? cases[r.id].amount : 0),
    };
  });
}
let page = 0,
  filtered = [];
const size = 7;
const scope = () => records().filter((r) => area === areas[0] || r.area === area);
const match = (r, status) =>
  status === 'all' || (status === 'open' ? r.status !== 'clear' : r.status === status);
const button = (text, attrs) => `<button ${attrs}>${text}</button>`;
const badge = (r) => `<span class="badge ${r.status}">${labels[r.status]}</span>`;
function render() {
  renderInbox();
  const returns = {
    '#applications': 'apply',
    '#scan': 'apply',
    '#repayments': 'repay',
    '#board': 'slide6',
    '#ask': 'slide4',
  };
  $('back').href =
    'index.html?area=' + encodeURIComponent(area) + '#' + (returns[location.hash] || 'dashboard');
  $('changes').textContent = historyLog.length;
  $('areas').innerHTML = areas
    .map((a) => button(a, `data-area="${a}" aria-pressed="${area === a}"`))
    .join('');
  const rows = scope();
  const pending = rows.filter((r) => r.status !== 'clear');
  const next =
    pending.find((r) => r.status === 'payment' && cases[r.id].entry !== cases[r.id].amount && !r.held) ||
    pending.find((r) => !r.held) ||
    pending[0];
  const step =
    next?.status === 'payment' && cases[next.id].entry !== cases[next.id].amount && !next.corrected
      ? 'Compare the invoice with the loan agreement.'
      : {
          payment: 'Check the payment with finance.',
          document: 'Check the missing document.',
          renewal: 'Check the loan review date.',
        }[next?.status];
  $('nextCase').innerHTML = next
    ? `<h2>${pending.length} to follow up</h2><p>${step}</p>${button('Open ' + next.name + '’s file', `class="primary" data-id="${next.id}"`)}`
    : '<h2>File checks complete</h2><p>No pending file checks in this area.</p>';

  $('metrics').innerHTML = [
    ['all', 'Students funded'],
    ['payment', 'Overdue invoices'],
    ['document', 'Missing documents'],
    ['renewal', 'Reviews due'],
  ]
    .map(([value, label]) =>
      button(
        `<span>${label}</span><b>${rows.filter((r) => match(r, value)).length}</b>`,
        `data-filter="${value}" aria-pressed="${$('status').value === value}"`,
      ),
    )
    .join('');
  const students = records(),
    awards = sum(students, 'award'),
    paid = sum(students, 'paid'),
    budget = bursaryLimit;
  $('left').textContent = money(budget - awards) + ' available';
  $('budget').innerHTML =
    `<div class="track"><div style="width:${(awards / budget) * 100}%"><div style="width:${(paid / awards) * 100}%"></div></div></div>
    ${facts([
      ['Total budget', money(budget)],
      ['Approved loans', money(awards)],
      ['Advanced to date', money(paid)],
      ['Still committed', money(awards - paid)],
    ])}`;
  if (lastQuestion) displayAnswer();
  list();
}
function list() {
  const term = $('search').value.toLowerCase().trim();
  filtered = (matched ? records().filter((r) => matched.has(r.id)) : scope())
    .filter(
      (r) =>
        match(r, $('status').value) &&
        [r.id, r.name, r.institution].some((s) => s.toLowerCase().includes(term)),
    )
    .sort(
      (a, b) => Number(a.status === 'clear') - Number(b.status === 'clear') || a.id.localeCompare(b.id),
    );
  page = Math.min(page, Math.max(0, Math.ceil(filtered.length / size) - 1));
  const start = page * size,
    rows = filtered.slice(start, start + size);
  $('list').innerHTML =
    rows
      .map((r) =>
        button(
          `<span><b>${r.name}</b><sub>${r.id}</sub></span><span>${r.area}</span><span>${money(r.award)}</span>${badge(r)}`,
          `class="student" data-id="${r.id}"`,
        ),
      )
      .join('') || '<p>No matching students. <button data-filter="all">Clear filters</button></p>';
  $('matchInfo').hidden = !matched;
  $('range').textContent = filtered.length
    ? `${start + 1}–${start + rows.length} of ${filtered.length} students`
    : '0 students';
  $('prev').disabled = !page;
  $('next').disabled = start + size >= filtered.length;
  $('csv').disabled = !filtered.length;
}
function filter(value) {
  matched = null;
  $('search').value = '';
  $('status').value = value;
  page = 0;
  render();
}
function facts(entries) {
  return (
    '<dl>' +
    entries.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('') +
    '</dl>'
  );
}
function open(kind, title, body) {
  $('kind').textContent = kind;
  $('title').textContent = title;
  $('body').innerHTML = body;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('close').focus();
}
function task(r) {
  const c = cases[r.id];
  if (r.status === 'clear')
    return '<p>No document, invoice or annual review is pending. See Repayments for instalments.</p>';
  const act = (action, text) =>
    button(
      text,
      `class="${action === 'hold' ? 'secondary' : 'primary'}" data-act="${action}" data-student="${r.id}"`,
    );
  let content;
  if (r.issue === 'payment') {
    const mismatch = (c.entry !== c.amount || c.approved !== c.amount) && !r.corrected;
    content = `<h3>${c.item} · Due ${c.due}</h3>${facts([
      ['Register', money(mismatch ? c.entry : c.amount)],
      ['Invoice', money(c.amount)],
    ])}`;
    content += mismatch
      ? `<p>The loan agreement confirms ${money(c.approved)}. The register differs by ${money(Math.abs(c.entry - c.approved))}.</p>
      ${c.approved === c.amount ? act('correct', 'Correct to ' + money(c.approved)) : 'The invoice also differs. Refer it to finance.'}${r.held ? '<p>On hold for finance review.</p>' : act('hold', 'Ask finance to check')}`
      : `<p>${r.corrected ? 'Amount corrected. ' : ''}Record the transfer once finance confirms it. This only updates the register.</p>${act('payment', 'Record ' + money(c.amount) + ' as paid')}`;
  } else if (r.issue === 'document') {
    const message = incoming.find((m) => m.id === r.id);
    content = message
      ? `<h3>${c.item}</h3><p>Outlook attachment · ${message.file}</p>
      <div class="attachment">${message.attachment
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .split(/\r?\n/)
        .slice(1)
        .map((line) => `<div>${line}</div>`)
        .join('')}</div>
      <p>The name and student number match. Check the attachment before filing it.</p>
      ${act('document', 'Verify and file')} <button data-finish>Leave for later</button>`
      : `<h3>${c.item}</h3><p>Waiting for the student to send this document.</p>`;
  } else {
    content = `<h3>Review due ${c.item}</h3><p>Check the results and next term’s fees. Students must reapply each year. This check cannot approve another year.</p>${act('renewal', 'Complete review')}`;
  }
  return `<div class="task">${content}<p>Source · ${c.source}</p></div>`;
}
function profile(id) {
  const loan = loans.ledger().find((row) => row.id === id);
  const r = records().find((s) => s.id === id);
  open(
    r.id + ' / ' + r.area,
    r.name,
    `${badge(r)}<p>${r.institution}<br>${r.course} · Year ${r.year}</p>
    ${facts([
      ['Loan ceiling', money(r.award)],
      ['Advanced to date', money(r.paid)],
      ['Still to advance', money(r.award - r.paid)],
      ['Repaid', money(loan.repaid)],
      ['Loan balance', money(loan.balance)],
      ['Overdue instalments', money(loan.due)],
      ['Repayment starts', loan.studyingPayments ? 'During study' : 'After study'],
    ])}
    ${task(r)}<details class="sources"><summary>Student folder · ${r.area} / ${r.id}</summary>
 ${facts([
   ['Loan agreement', money(r.award)],
   ['Payments in Excel', money(r.paid)],
   [
     'Proof of registration',
     r.status === 'document' && cases[r.id].item === 'Proof of registration' ? 'To file' : 'Filed',
   ],
   [
     'Results statement',
     r.status === 'document' && cases[r.id].item === 'Results statement' ? 'To file' : 'Filed',
   ],
   ['Review date', r.review],
 ])}</details>${activity(historyLog.filter((e) => e.id === id))}`,
  );
}
function activity(events) {
  return events.length
    ? '<h3>Latest changes</h3>' +
        events
          .slice()
          .reverse()
          .map((e) => `<p>${e.id} · ${actions[e.action]}</p>`)
          .join('')
    : '';
}
function pendingMail() {
  return incoming.filter((m) =>
    records().some(
      (r) => r.id === m.id && r.status === 'document' && (area === areas[0] || area === r.area),
    ),
  );
}
function renderInbox() {
  const messages = pendingMail();
  $('inboxTitle').textContent = messages.length
    ? messages.length + (messages.length === 1 ? ' document needs' : ' documents need') + ' checking'
    : 'No documents waiting';
  $('inboxHint').textContent = messages.length
    ? 'Check each attachment against the student’s name and number before filing it.'
    : 'There’s nothing left to file here.';
  $('inboxOpen').hidden = !messages.length;
}
$('inboxOpen').onclick = () => profile(pendingMail()[0].id);
$('word').onclick = downloadWord;
$('findToggle').onclick = () => {
  const visible = $('ask').hidden;
  $('ask').hidden = !visible;
  $('findToggle').setAttribute('aria-expanded', String(visible));
  if (visible) {
    startSearch();
    $('question').focus();
  }
};
const prompts = [
  'Who needs attention?',
  'Which payments are overdue?',
  'How much have students repaid?',
  'Who has missing documents?',
  'How much funding is left?',
];
$('questions').innerHTML = prompts.map((q, i) => button(q, `data-ask="${i}"`)).join('');
let worker,
  request = 0,
  lastQuestion = '',
  lastHint,
  matched = null;
let semanticReady;
const startSearch = () =>
  (semanticReady ??= new Promise((resolve) => {
    if (location.protocol === 'file:' || !window.Worker) return resolve(false);
    worker = new Worker('language/model.js');
    worker.onerror = () => resolve(false);
    worker.onmessage = ({ data }) => resolve(Boolean(data.ready));
  }));
function semanticIntent(question, id) {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(undefined), 4500);
    startSearch().then((ok) => {
      if (!ok || id !== request) {
        clearTimeout(timeout);
        resolve(undefined);
        return;
      }
      worker.onmessage = ({ data }) => {
        if (data.id !== id && !data.error) return;
        clearTimeout(timeout);
        resolve(data.label);
      };
      worker.postMessage({ question, id });
    });
  });
}
function displayAnswer() {
  const result =
    repaymentAnswer(lastQuestion) ||
    governanceAnswer(lastQuestion.toLowerCase(), records()) ||
    answerRegister(lastQuestion, records(), area, cases, lastHint);
  const reply = $('reply');
  reply.replaceChildren();
  for (const [tag, value] of [
    ['small', lastQuestion],
    ['p', result.text],
    ['small', result.source],
  ]) {
    if (!value) continue;
    const element = document.createElement(tag);
    element.textContent = value;
    reply.append(element);
  }
  const controls = document.createElement('div');
  controls.className = 'controls';
  controls.innerHTML =
    (result.source.startsWith('Loan repayments') ? button('Check repayments', 'data-ledger') : '') +
    (result.source.includes('board report') ? button('Open board report', 'data-report') : '') +
    (result.ids.length ? button('Show students (' + result.ids.length + ')', 'data-results') : '') +
    button('Dismiss', 'data-dismiss');
  if (result.ids.length <= 3)
    for (const id of result.ids) {
      const r = register.find((row) => row.id === id);
      controls.append(Object.assign(document.createElement('button'), { textContent: 'Open ' + r.name }));
      controls.lastChild.dataset.id = id;
    }
  reply.append(controls);
  if (matched) matched = new Set(result.ids);
  return result;
}
async function submitQuestion(text) {
  let question = text.trim();
  if (!question) {
    $('question').focus();
    return;
  }
  const id = ++request;
  const followUp = question.match(
    /^(?:and|how about|what about|and what about) (?:in |for )?(Umlazi|Chatsworth|Phoenix|Durban|all areas)[?.! ]*$/i,
  );
  if (followUp && lastQuestion) {
    const base = lastQuestion
      .replace(/\b(umlazi|chatsworth|phoenix|durban|all areas)\b/gi, '')
      .replace(/[?.! ]+$/, '')
      .replace(/ (in|for|from)$/i, '');
    question = base + ' in ' + followUp[1] + '?';
  }

  $('question').value = '';
  $('question').blur();
  $('ask').scrollIntoView({ block: 'nearest' });
  $('reply').textContent = 'Checking the register…';
  const hint =
    prompts.includes(question) || isRepaymentQuestion(question)
      ? undefined
      : await semanticIntent(question, id);
  if (request !== id) return;
  lastQuestion = question;
  lastHint = hint;
  matched = null;
  displayAnswer();
  list();
}
$('questionForm').onsubmit = (e) => {
  e.preventDefault();
  submitQuestion($('question').value);
};

function clearAnswer() {
  request++;
  lastQuestion = '';
  matched = null;
  $('reply').replaceChildren();
  $('question').value = '';
}
$('close').onclick = () => modal.close();
$('search').oninput = () => {
  page = 0;
  list();
};
$('status').onchange = () => {
  matched = null;
  page = 0;
  render();
};
$('prev').onclick = () => {
  page--;
  list();
};
$('next').onclick = () => {
  page++;
  list();
};
$('log').onclick = () =>
  open(
    'This tab',
    'Changes in this tab',
    activity(historyLog) || '<p>No changes yet. Open UM-014 to try a correction.</p>',
  );
$('reset').onclick = () =>
  open(
    'Practice session',
    'Reset all changes?',
    '<p>This restores the original 52 records and clears your changes.</p><button class="primary" data-reset>Reset all changes</button>',
  );
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.area) {
    clearAnswer();
    area = d.area;
    filter('all');
  }
  if (d.filter) {
    modal.close();
    filter(d.filter);
    document.querySelector('.records').scrollIntoView({ block: 'nearest' });
  }
  if (d.id) profile(d.id);
  if ('finish' in d) modal.close();
  if ('ledger' in d) showView('repayments');
  if ('report' in d) {
    showView('board');
    window.scrollTo(0, 0);
  }
  if (d.ask !== undefined) submitQuestion(prompts[+d.ask]);
  if ('results' in d) {
    const { ids } = displayAnswer();
    matched = new Set(ids);
    $('status').value = 'all';
    $('search').value = '';
    page = 0;
    list();
    document.querySelector('.records').scrollIntoView({ block: 'start' });
  }
  if ('dismiss' in d) {
    clearAnswer();
    list();
    $('question').focus();
  }
  if (d.act) {
    historyLog.push({ id: d.student, action: d.act });
    sessionStorage.setItem(key, JSON.stringify(historyLog));
    render();
    const updated = records().find((r) => r.id === d.student);
    if (updated.status === 'clear') {
      const next =
        scope().find((r) => r.id === pendingMail()[0]?.id) || scope().find((r) => r.status !== 'clear');
      open(
        'Saved in this tab',
        updated.name,
        `<p>${actions[d.act]}. This file check is complete.</p>${next ? button('Next file · ' + next.name, `class="primary" data-id="${next.id}"`) : ''} <button data-finish>Done</button>`,
      );
    } else profile(d.student);
  }
  if ('reset' in d) {
    clearAnswer();
    historyLog = [];
    sessionStorage.removeItem(key);
    loans.reset();
    area = areas[0];
    filter('all');
    modal.close();
  }
});
$('csv').onclick = () => {
  const rows = [
    ['ID', 'Name', 'Area', 'Institution', 'Course', 'Year', 'Loan ceiling ZAR', 'Advanced ZAR', 'Status'],
    ...filtered.map((r) => [
      r.id,
      r.name,
      r.area,
      r.institution,
      r.course,
      r.year,
      r.award,
      r.paid,
      labels[r.status],
    ]),
  ];
  const csv = rows
    .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'fictional-student loans.csv';
  a.click();
  URL.revokeObjectURL(a.href);
};
render();

$('print').onclick = () => window.print();
const views = ['staff', 'applications', 'repayments', 'board'];
function showView(view, scan = false) {
  const loanView = view === 'applications' || view === 'repayments';
  $('board').hidden = view !== 'board';
  $('workspace').hidden = view !== 'staff';
  $('loanView').hidden = !loanView;
  for (const name of views) $(name + 'Tab').setAttribute('aria-pressed', String(view === name));
  $('pageTitle').textContent = view === 'board' ? 'Board report' : 'Student loans';
  if (loanView) loans.render(view, scan);
  if (view === 'board') renderBoard();
  if (view === 'staff' && lastQuestion) render();
}
for (const name of views) $(name + 'Tab').onclick = () => showView(name);
const startView = location.hash.slice(1);
if (startView === 'scan') showView('applications', true);
else if (views.includes(startView)) showView(startView);
if (location.hash === '#ask') $('findToggle').click();

if (window.parent !== window && window.name === 'dasher-presentation') {
  const notifyDeck = (action) =>
    window.parent.postMessage('dasher:' + action, location.protocol === 'file:' ? '*' : location.origin);
  $('back').onclick = (event) => {
    event.preventDefault();
    notifyDeck('back');
  };
  document.addEventListener('keydown', (event) => {
    if (
      modal.open ||
      event.repeat ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.target.isContentEditable ||
      event.target.closest('input, textarea, select')
    )
      return;
    if (event.key.toLowerCase() === 'f') notifyDeck('fullscreen');
  });
}
