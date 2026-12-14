const $ = (selector) => document.querySelector(selector);
const slides = [...document.querySelectorAll('section')];
const dialog = $('dialog');
const label = (index) => slides[index].getAttribute('aria-label');
const number = (index) => String(index + 1).padStart(2, '0');
const choice = (text, tag, action) =>
  `<button class="choice" ${action}>${text}<small>${tag}</small></button>`;
const neighbours = register.filter(({ id }) => ['CH-005', 'CH-006', 'CH-007', 'CH-008'].includes(id));
for (const sheet of document.querySelectorAll('.workbook')) {
  const results = sheet.closest('#updated') ? 'Received' : 'Outstanding';
  sheet.innerHTML = `
    <div class="appBar"><b>Excel</b> Loan register.xlsx</div>
    <div class="formula"><b>C8</b><i>fx</i>${results}</div>
    <table aria-label="Chatsworth loan register">
      <thead>
        <tr><th></th><th>A</th><th>B</th><th class="axis">C</th></tr>
        <tr><th>1</th><th>Student ID</th><th>Name</th><th>Results</th></tr>
      </thead>
      <tbody>${neighbours
        .map(({ id, name }) => {
          const selected = id === 'CH-007';
          return `<tr class="${selected ? 'studentRow' : ''}">
          <th>${Number(id.slice(3)) + 1}</th><td>${id}</td><td>${name}</td>
          <td>${selected ? results : 'Received'}</td>
        </tr>`;
        })
        .join('')}</tbody>
    </table>
    <div class="sheetTabs"><b>Chatsworth</b> Umlazi　 Phoenix</div>
    <div class="callList"><b>Call list.xlsx</b><span>CH-007 · Busisiwe Sithole</span><strong>Call due</strong></div>`;
}
const areas = [
  {
    name: 'Umlazi',
    files: [
      ['UM-014', 'Overdue tuition', 'Compare the invoice and loan agreement before releasing funds.'],
      [
        'UM-021',
        'Registration to check',
        'Itumeleng’s proof of registration is in the inbox. Check it before sending a reminder.',
      ],
      ['UM-008', 'Review due 28 March', 'Check the latest results before the annual review.'],
    ],
  },
  {
    name: 'Chatsworth',
    files: [
      ['CH-003', 'Accommodation invoice overdue', 'Confirm the accommodation invoice with finance.'],
      [
        'CH-007',
        'Results to check',
        'Busisiwe’s results are in the inbox. Match her name and student number before filing the attachment.',
      ],
    ],
  },
  {
    name: 'Phoenix',
    files: [['PH-011', 'Review due 31 March', 'Confirm next term’s fees with the institution.']],
  },
];
const all = { name: 'All areas', files: areas.flatMap((a) => a.files) };
areas.push(all);
for (const area of areas) {
  area.count = register.filter((student) => area === all || student.area === area.name).length;
}
const sources = [
  [
    'Loan register',
    'R8 500',
    'March spreadsheet · Row 14',
    'This is the amount in Excel. Payment was due on 10 March.',
  ],
  ['Loan agreement', 'R5 800', 'Loan agreement · Page 2', 'This is the amount approved for March tuition.'],
  [
    'College invoice',
    'R5 800',
    'March invoice · Line 1',
    'The college charged R5 800. Finance has no record of a payment yet.',
  ],
];
const groups = Object.groupBy(window.questions, (q) => q.topic);
const topics = ['Coverage', 'Payments', 'Documents', 'Reapplications', 'Budget'];
topics.push(...Object.keys(groups).filter((t) => !topics.includes(t)));
const rand = (value) => 'R' + value.toLocaleString('en-US').replaceAll(',', ' ');
let selectedQuestion = 4;
function reportAnswer(topic, rows) {
  const umlazi = rows.filter((r) => r.area === 'Umlazi');
  const remaining = programme.bursaryLimit - rows.reduce((total, r) => total + r.award, 0);
  if (topic === 'Coverage')
    return [
      umlazi.length + ' students',
      'Files needing follow-up in Umlazi · ' + umlazi.filter((r) => r.status !== 'clear').length,
      'March register · Home area',
    ];
  if (topic === 'Budget')
    return [
      rand(remaining) + ' left',
      rand(programme.bursaryLimit - remaining) +
        ' of the ' +
        rand(programme.bursaryLimit) +
        ' loan budget is already promised to students.',
      'Budget sheet · Uncommitted funds',
    ];
  const pending = (status) => rows.filter((r) => r.status === status);
  const describe = (list, text) =>
    list.map((r) => r.name + ' · ' + text(programme.cases[r.id])).join('. ') || 'No outstanding items.';
  if (topic === 'Payments') {
    const unpaid = pending('payment');
    return [
      rand(unpaid.reduce((sum, r) => sum + programme.cases[r.id].amount, 0)) + ' overdue',
      describe(unpaid, (c) => c.item + ' ' + rand(c.amount)),
      'Payment log · Due before 15 March',
    ];
  }
  if (topic === 'Documents') {
    const docs = pending('document');
    return [
      docs.length + (docs.length === 1 ? ' document to check' : ' documents to check'),
      describe(docs, (c) => c.item),
      'Document checklist · Missing items',
    ];
  }
  const reviews = pending('renewal');
  return [
    reviews.length + (reviews.length === 1 ? ' review' : ' reviews'),
    describe(reviews, (c) => c.item),
    'Loan files · Review dates',
  ];
}
let selectedArea = 0;
function refreshFiling() {
  const rows = loanRecords(loadActions());
  const filed = rows.find((r) => r.id === 'CH-007').status === 'clear';
  $('#resultStatus').textContent = filed ? 'Filed' : 'In the inbox';
  $('#openCount').textContent = rows.filter((r) => r.status !== 'clear').length;
  $('#missingCount').textContent = rows.filter((r) => r.status === 'document').length;
  $('#closingResult').textContent = filed
    ? 'Her results are on file. Nobody needs to phone her for another copy.'
    : 'Her results are in the inbox. Check the attachment before asking her for another copy.';
  $('#filingPrompt').textContent = filed
    ? 'Her results are on file. The board report now shows the updated count.'
    : 'Check her name and student number against the attachment. Watch the totals when you file her results.';
  $('#inboxLink').textContent = filed ? 'View the register' : 'Open the inbox';
  $('#registerHint').textContent = filed
    ? 'Busisiwe’s results are filed. Choose All areas to see who still needs a follow-up.'
    : 'Select Chatsworth to find Busisiwe’s file, or All areas to see the full list.';
  ask(selectedQuestion, rows);
  showArea(selectedArea, rows);
}
function showArea(index, rows = loanRecords(loadActions())) {
  selectedArea = index;
  const area = areas[index];
  const open = new Set(rows.filter((r) => r.status !== 'clear').map((r) => r.id));
  const files = area.files.filter(([id]) => open.has(id));
  $('#explore').href = 'dashboard.html?area=' + encodeURIComponent(area.name);
  $('#areas').innerHTML = areas
    .map((a, i) => `<button data-area="${i}" aria-pressed="${i === index}">${a.name}</button>`)
    .join('');
  $('#stats').innerHTML = [
    [area.count, 'Students funded'],
    [files.length, 'Need follow-up'],
    [area.count - files.length, 'Up to date'],
  ]
    .map(([n, s]) => `<div><strong>${n}</strong>${s}</div>`)
    .join('');
  $('#queue').textContent = area.name + (files.length ? ' · Open files' : ' · No files to follow up');
  $('#cases').innerHTML = files
    .map(([id, task]) => `<button class="case" data-file="${id}">${id}<span>${task}</span></button>`)
    .join('');
}
function showSource(index) {
  $('#sources').innerHTML = sources
    .map(([name], i) => choice(name, '', `data-source="${i}" aria-pressed="${index === i}"`))
    .join('');
  const [name, value, ref, note] = sources[index];
  $('#proof').innerHTML = `<small>${name} · UM-014</small><h3>${value}</h3><p>${note}</p><b>${ref}</b>`;
}
function decide(value) {
  $('#decision').innerHTML = value
    ? `<p>${value === 'approve' ? 'You’ve approved the correction. Finance still needs to check the payment.' : 'The amount stays at R8 500 until finance checks the invoice.'}</p><button data-decision="">Change decision</button>`
    : '<p>Correcting the amount won’t release any money.</p><button class="primary" data-decision="approve">Correct to R5 800</button> <button data-decision="hold">Refer to finance</button>';
}
function ask(index, rows = loanRecords(loadActions())) {
  selectedQuestion = index;
  $('#prompts').innerHTML = topics
    .slice(0, 5)
    .map((t, i) => choice(groups[t][0].question, '', `data-ask="${i}" aria-pressed="${i === index}"`))
    .join('');
  const [title, response, ref] = reportAnswer(topics[index], rows);
  $('#answer').innerHTML = `<h3>${title}</h3><p>${response}</p><b>${ref}</b>`;
}
function openPanel(title, html) {
  $('#dialogTitle').textContent = title;
  $('#detail').innerHTML = html;
  dialog.showModal();
  dialog.scrollTop = 0;
}
$('#library').onclick = () => {
  openPanel(
    '100 example questions',
    `<p class="hint">Choose a topic to narrow the list. These examples don’t come from a staff survey.</p><select aria-label="Filter by topic"><option value="">All topics</option>${topics.map((t) => `<option value="${t}">${t} (${groups[t].length})</option>`).join('')}</select><ol></ol>`,
  );
  const select = $('select');
  select.onchange = () => {
    $('ol').innerHTML = (groups[select.value] || questions).map((q) => `<li>${q.question}</li>`).join('');
  };
  select.onchange();
};
if (document.fullscreenEnabled) {
  const button = document.createElement('button');
  button.id = 'fullscreen';
  button.setAttribute('aria-keyshortcuts', 'F');
  const compact = matchMedia('(max-width: 700px)');
  function syncFullscreen() {
    const active = Boolean(document.fullscreenElement);
    const action = active ? 'Exit full screen' : 'Full screen';
    button.title = action + ' (F)';
    button.setAttribute('aria-label', action);
    button.textContent = compact.matches ? (active ? '↙' : '⛶') : action;
    $('header small').style.display = innerWidth <= 440 ? 'none' : '';
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      openPanel(
        'Full screen unavailable',
        '<p>Open the presentation in its own tab or use your browser’s full-screen command.</p>',
      );
    }
  }
  button.onclick = toggleFullscreen;
  $('#menu').after(button);
  document.addEventListener('fullscreenchange', syncFullscreen);
  window.addEventListener('resize', syncFullscreen);
  syncFullscreen();
}
// Navigating the top-level document would end the browser's full-screen session.
const deck = $('#root');
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="dashboard.html"]');
  if (
    !link ||
    !document.fullscreenElement ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey
  )
    return;
  event.preventDefault();

  const frame = document.createElement('iframe');
  frame.name = 'dasher-presentation';
  frame.title = 'Student loans';
  frame.src = link.href;
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:var(--paper)';
  const scroll = window.scrollY;
  deck.inert = true;
  document.body.style.overflow = 'hidden';
  document.body.append(frame);
  frame.focus();

  function handleDashboard(message) {
    if (
      message.source !== frame.contentWindow ||
      (location.protocol !== 'file:' && message.origin !== location.origin)
    )
      return;
    if (message.data === 'dasher:fullscreen') $('#fullscreen').click();
    if (message.data !== 'dasher:back') return;
    window.removeEventListener('message', handleDashboard);
    frame.remove();
    refreshFiling();
    deck.inert = false;
    document.body.style.overflow = '';
    link.focus({ preventScroll: true });
    window.scrollTo(0, scroll);
  }
  window.addEventListener('message', handleDashboard);
});

$('#menu').onclick = () =>
  openPanel('Contents', slides.map((s, i) => choice(label(i), number(i), `data-go="${i}"`)).join(''));
$('#close').onclick = () => dialog.close();
refreshFiling();
showSource(0);
decide('');
$('#steps').innerHTML = slides
  .map((s, i) => `<button data-go="${i}" aria-label="${label(i)}" title="${label(i)}"></button>`)
  .join('');
let current = -1;
function displaySlide(index) {
  if (index === current) return;
  current = index;
  slides.forEach((s, i) => {
    s.hidden = i !== index;
    s.classList.toggle('active', i === index);
    $('#steps').children[i].setAttribute('aria-current', i === index ? 'step' : 'false');
  });
  $('#counter').textContent = number(index) + ' / ' + number(slides.length - 1) + '　' + label(index);
  $('#prev').disabled = index === 0;
  $('#next').textContent = index === slides.length - 1 ? '↺' : '→';
  $('#next').setAttribute('aria-label', index === slides.length - 1 ? 'Restart' : 'Next slide');
}
const tl = gsap.timeline({ paused: true });
slides.forEach((slide, i) =>
  tl.fromTo(
    slide.firstElementChild,
    { y: 16, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.38, ease: 'power2.out', immediateRender: false },
    i * 8,
  ),
);
tl.to({}, { duration: 0.01 }, slides.length * 8 - 0.01);
tl.eventCallback('onUpdate', () => displaySlide(Math.min(slides.length - 1, Math.floor(tl.time() / 8))));
window.__timelines = window.__timelines || {};
window.__timelines.main = tl;
function go(index) {
  if (index < 0 || index >= slides.length) return;
  dialog.close();
  displaySlide(index);
  gsap.killTweensOf(tl);
  tl.pause().seek(index * 8 + 0.4);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    tl.tweenFromTo(index * 8, index * 8 + 0.4, { overwrite: true });
  window.scrollTo(0, 0);
}
$('#prev').onclick = () => go(current - 1);
$('#next').onclick = () => go((current + 1) % slides.length);
document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  const d = button.dataset;
  if ('go' in d) go(+d.go);
  if ('area' in d) showArea(+d.area);
  if ('ask' in d) ask(+d.ask);
  if ('source' in d) showSource(+d.source);
  if ('decision' in d) decide(d.decision);
  if (d.file) {
    const [id, task, note] = all.files.find((f) => f[0] === d.file);
    openPanel(
      id + ' · ' + task,
      `<p>${note}</p>${id === 'UM-014' ? '<button class="primary" data-go="6">Check the amounts</button>' : ''}`,
    );
  }
});
document.addEventListener('keydown', (e) => {
  if (deck.inert || dialog.open || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.target.isContentEditable || e.target.closest('input, textarea, select')) return;
  if (e.key.toLowerCase() === 'f' && !e.repeat) $('#fullscreen')?.click();
  if (e.key === 'Escape' && document.fullscreenElement) document.exitFullscreen();
  if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) go(current + (e.shiftKey ? -1 : 1));
    return;
  }
  if (e.key === 'ArrowRight') go(current + 1);
  if (e.key === 'ArrowLeft') go(current - 1);
  if (e.key === 'Home') go(0);
  if (e.key === 'End') go(slides.length - 1);
});
displaySlide(0);
tl.seek(0.4);

if (location.hash === '#dashboard') {
  const selected = new URLSearchParams(location.search).get('area');
  showArea(
    Math.max(
      0,
      areas.findIndex((a) => a.name === selected),
    ),
  );
  go(slides.indexOf($('#slide1')));
} else {
  const returnIndex = slides.findIndex((slide) => '#' + slide.id === location.hash);
  if (returnIndex >= 0) go(returnIndex);
}
