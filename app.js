const $ = (selector) => document.querySelector(selector);
const slides = [...document.querySelectorAll('section')];
const dialog = $('dialog');
const label = (index) => slides[index].getAttribute('aria-label');
const number = (index) => String(index + 1).padStart(2, '0');
const choice = (text, tag, action) =>
  `<button class="choice" ${action}>${text}<small>${tag}</small></button>`;
const areas = [
  {
    name: 'Umlazi',
    files: [
      ['UM-014', 'Overdue tuition', 'Compare the invoice and award before releasing funds.'],
      ['UM-021', 'Missing registration', 'Request proof of registration from the student.'],
      ['UM-008', 'Renewal due 28 March', 'Check the latest results before the renewal meeting.'],
    ],
  },
  {
    name: 'Chatsworth',
    files: [
      ['CH-003', 'Overdue housing payment', 'Confirm the accommodation invoice with finance.'],
      ['CH-007', 'Missing results', 'Ask the institution for a verified results statement.'],
    ],
  },
  {
    name: 'Phoenix',
    files: [['PH-011', 'Renewal due 31 March', 'Confirm next term’s fees with the institution.']],
  },
];
const all = { name: 'All areas', files: areas.flatMap((a) => a.files) };
areas.push(all);
for (const area of areas) {
  area.count = register.filter((student) => area === all || student.area === area.name).length;
}
const sources = [
  [
    'Bursary register',
    'R8 500',
    'March spreadsheet · Row 14',
    'The team entered this tuition amount for UM-014. Payment was due on 10 March.',
  ],
  [
    'Signed award',
    'R5 800',
    'Award letter · Page 2',
    'The signed letter approves this amount for March tuition.',
  ],
  [
    'Student account',
    'R5 800',
    'March invoice · Line 1',
    'The institution billed this amount. The payment log shows no matching transfer.',
  ],
];
const answers = {
  Coverage: [
    '24 students',
    '24 of the 52 active bursary holders live in Umlazi. Three need a follow-up.',
    'March register · Home area',
  ],
  Payments: [
    '2 overdue',
    'UM-014 in Umlazi and CH-003 in Chatsworth. Ask finance to check the invoices before paying.',
    'Payment log · Due before 15 March',
  ],
  Documents: [
    '2 incomplete files',
    'UM-021 needs proof of registration. CH-007 needs a results statement.',
    'Document checklist · Missing items',
  ],
  Renewals: [
    '2 renewals',
    'UM-008 is due on 28 March and PH-011 on 31 March. Check both files before the panel meets.',
    'Award letters · Review dates',
  ],
  Budget: [
    'R120 000 left',
    'The annual budget is R1 200 000. Signed awards commit R1 080 000, including unpaid amounts.',
    'Budget sheet · Uncommitted funds',
  ],
};
const groups = Object.groupBy(window.questions, (q) => q.topic);
const topics = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length);
function showArea(index) {
  const area = areas[index];
  $('#explore').href = 'dashboard.html?area=' + encodeURIComponent(area.name);
  $('#areas').innerHTML = areas
    .map((a, i) => `<button data-area="${i}" aria-pressed="${i === index}">${a.name}</button>`)
    .join('');
  $('#stats').innerHTML = [
    [area.count, 'Sponsored students'],
    [area.files.length, 'Need follow-up'],
    [area.count - area.files.length, 'Up to date'],
  ]
    .map(([n, s]) => `<div><strong>${n}</strong>${s}</div>`)
    .join('');
  $('#queue').textContent = area.name + ' · Open files';
  $('#cases').innerHTML = area.files
    .map(([id, task]) => `<button class="case" data-file="${id}">${id}<span>${task} ↗</span></button>`)
    .join('');
}
function showSource(index) {
  $('#sources').innerHTML = sources
    .map(([name], i) => choice(name, '→', `data-source="${i}" aria-pressed="${index === i}"`))
    .join('');
  const [name, value, ref, note] = sources[index];
  $('#proof').innerHTML = `<small>${name} · UM-014</small><h3>${value}</h3><p>${note}</p><b>${ref}</b>`;
}
function decide(value) {
  $('#decision').innerHTML = value
    ? `<p>${value === 'approve' ? 'Correction approved in this example. Finance still needs to authorise payment.' : 'On hold. Ask finance to verify the invoice. The register stays unchanged.'}</p><button data-decision="">Try again</button>`
    : '<p>What would you do in this example?</p><button class="primary" data-decision="approve">Approve correction</button> <button data-decision="hold">Hold</button>';
}
function ask(index) {
  $('#prompts').innerHTML = topics
    .slice(0, 5)
    .map((t, i) =>
      choice(
        groups[t][0].question,
        groups[t].length + ' / 100',
        `data-ask="${i}" aria-pressed="${i === index}"`,
      ),
    )
    .join('');
  const [title, response, ref] = answers[topics[index]];
  $('#answer').innerHTML =
    `<small>Sample answer</small><h3>${title}</h3><p>${response}</p><b>${ref}</b>`;
}
function openPanel(title, html) {
  $('#dialogTitle').textContent = title;
  $('#detail').innerHTML = html;
  dialog.showModal();
  dialog.scrollTop = 0;
}
$('#library').onclick = () => {
  openPanel(
    '100 simulated questions',
    `<p class="hint">Grouped by topic. The first question represents each topic.</p><select aria-label="Filter by topic"><option value="">All topics</option>${topics.map((t) => `<option value="${t}">${t} (${groups[t].length})</option>`).join('')}</select><ol></ol>`,
  );
  const select = $('select');
  select.onchange = () => {
    $('ol').innerHTML = (groups[select.value] || questions)
      .map((q) => `<li>${q.question}</li>`)
      .join('');
  };
  select.onchange();
};
$('#menu').onclick = () =>
  openPanel('Contents', slides.map((s, i) => choice(label(i), number(i), `data-go="${i}"`)).join(''));
$('#close').onclick = () => dialog.close();
showArea(0);
showSource(0);
decide('');
ask(0);
$('#steps').innerHTML = slides
  .map((s, i) => `<button data-go="${i}" aria-label="${label(i)}"></button>`)
  .join('');
let current = -1;
function displaySlide(index) {
  if (index === current) return;
  current = index;
  slides.forEach((s, i) => {
    s.hidden = i !== index;
    s.classList.toggle('active', i === index);
    $('#steps').children[i].toggleAttribute('aria-current', i === index);
  });
  $('#counter').textContent = number(index) + ' / 08　' + label(index);
  $('#prev').disabled = index === 0;
  $('#next').textContent = index === 7 ? '↺' : '→';
  $('#next').setAttribute('aria-label', index === 7 ? 'Restart' : 'Next slide');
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
tl.to({}, { duration: 0.01 }, 63.99);
tl.eventCallback('onUpdate', () => displaySlide(Math.min(7, Math.floor(tl.time() / 8))));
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
      `<p>${note}</p>${id === 'UM-014' ? '<button class="primary" data-go="2">Check source files →</button>' : ''}`,
    );
  }
});
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowRight') go(current + 1);
  if (e.key === 'ArrowLeft') go(current - 1);
  if (e.key === 'Home') go(0);
  if (e.key === 'End') go(7);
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
  go(1);
}
