(() => {
  const key = 'dasher.intake.A03';
  const fields = {
    name: 'Applicant',
    identity: 'Sample ID',
    area: 'Home area',
    college: 'Institution',
    course: 'Course',
    year: 'Year of study',
    amount: 'Requested (R)',
    fee: 'Fee statement (R)',
  };
  const pages = { application: 'Application', fees: 'Fee statement' };
  const rand = (n) => 'R' + Number(n).toLocaleString('en-ZA').replace(/\s/g, ' ');
  const normal = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
  const gap = (data) => data.amount && data.fee && Math.abs(Number(data.amount) - Number(data.fee));
  let file = JSON.parse(sessionStorage.getItem(key) || 'null');
  let pending;
  function save(data) {
    file = data;
    sessionStorage.setItem(key, JSON.stringify(file));
  }
  const matches = (v) => normal(v.name) === normal(v.feeName) && normal(v.identity) === normal(v.feeId);
  function outstanding(data) {
    const items = ['Academic results missing'];
    if (gap(data)) items.push('Check the ' + rand(gap(data)) + ' difference with the applicant');
    const duplicate = [...programme.applications, ...register].find(
      (r) => normal(r.name) === normal(data.name),
    );
    if (duplicate) items.push('Possible duplicate · Check the name against file ' + duplicate.id);
    if (!matches(data)) items.push('Check the name and ID against the fee statement');
    return items;
  }
  function registerCsv() {
    const rows = programme.applications.map((f) => [f.id, f.name, f.course, f.amount, '']);
    rows.push([
      'A03',
      file.values.name,
      file.values.course,
      file.values.amount,
      outstanding(file.values).join('. '),
    ]);
    return csv([['File', 'Applicant', 'Course', 'Requested ZAR', 'Follow-up'], ...rows]);
  }
  function csv(rows) {
    return (
      '\ufeff' +
      rows
        .map((row) =>
          row
            .map((v) => {
              const value = String(v);
              return '"' + (/^\s*[=+@-]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"';
            })
            .join(','),
        )
        .join('\r\n')
    );
  }
  async function folder(button) {
    button.disabled = true;
    const contents = {
      'Applications.csv': fflate.strToU8(registerCsv()),
      'A03/Review.csv': fflate.strToU8(
        csv([
          ['Field', 'As read', 'Verified'],
          ...Object.entries(fields).map(([k, label]) => [label, file.original[k], file.values[k]]),
        ]),
      ),
      'A03/Follow-up.txt': fflate.strToU8(outstanding(file.values).join('\r\n')),
    };
    try {
      for (const [id, label] of Object.entries(pages)) {
        const response = await fetch('assets/intake/' + id + '.png');
        if (!response.ok) throw new Error();
        contents['A03/' + label + '.png'] = new Uint8Array(await response.arrayBuffer());
      }
      downloadFile('A03-application.zip', fflate.zipSync(contents, { level: 0 }), 'application/zip');
    } catch {
      button.textContent = 'Retry folder download';
    } finally {
      button.disabled = false;
    }
  }
  function mount(root, auto = false) {
    const panel = document.createElement('section');
    panel.id = 'intake';
    root.prepend(panel);
    function overview() {
      panel.innerHTML =
        '<div class="scanBar"><div><small>Incoming scans · Sample papers</small><h3></h3><p></p></div><div class="controls"><button class="primary" id="startScan"></button></div></div>';
      const filed = file?.stage === 'filed';
      panel.querySelector('h3').textContent = filed
        ? 'A03 · ' + file.values.name
        : 'Paper application and fee statement';
      panel.querySelector('p').textContent = filed
        ? 'On hold · ' + outstanding(file.values).join('. ')
        : 'Read two printed pages in this browser. Use fictional details only.';
      const start = panel.querySelector('#startScan');
      start.textContent = filed ? 'View filed papers' : file ? 'Continue review' : 'Scan application';
      start.onclick = begin;
      if (filed) downloads(panel.querySelector('.controls'));
    }
    function downloads(parent) {
      const button = document.createElement('button');
      button.textContent = 'Download folder';
      button.onclick = () => folder(button);
      parent.append(button);
      const excel = document.createElement('button');
      excel.textContent = 'Applications (CSV)';
      excel.onclick = () => downloadFile('Applications.csv', registerCsv(), 'text/csv;charset=utf-8');
      parent.append(excel);
    }
    async function begin() {
      panel.classList.add('openScan');
      panel.innerHTML = `<div class="scanBar"><h2>Sample application</h2><button id="scanClose">All applications</button></div>
      <div class="scanGrid"><div class="scanPaper"><div class="controls"><button data-paper="application">Application</button><button data-paper="fees">Fee statement</button></div>
      <img id="scanImage" alt=""></div><div id="scanReview" aria-live="polite"></div></div>`;
      const box = panel.querySelector('#scanReview');
      panel.querySelector('#scanClose').onclick = () => {
        loans.render('applications');
        window.scrollTo(0, 0);
      };
      function page(id) {
        const img = panel.querySelector('#scanImage');
        img.src = 'assets/intake/' + id + '.png';
        img.alt = 'Fictional ' + pages[id];
        panel
          .querySelectorAll('[data-paper]')
          .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.paper === id)));
      }
      for (const b of panel.querySelectorAll('[data-paper]')) b.onclick = () => page(b.dataset.paper);
      page('application');
      window.scrollTo(0, 0);
      if (!file) {
        box.innerHTML =
          '<h3>Reading both pages…</h3><progress aria-label="Reading sample scans"></progress><p>Opening the scanned pages…</p>';
        try {
          pending ||= window.readPacket((message) => {
            if (box.isConnected && box.querySelector('p')) box.querySelector('p').textContent = message;
          });
          const data = await pending;
          if (!panel.isConnected || !box.isConnected) return;
          if (!file) save({ stage: 'review', original: data, values: { ...data } });
        } catch {
          pending = null;
          box.innerHTML =
            '<p>Couldn’t read these pages. Check your connection and open the published demo.</p><button>Try again</button>';
          box.querySelector('button').onclick = begin;
          return;
        }
      }
      const filed = file.stage === 'filed';
      box.innerHTML = `<h3>${filed ? 'A03 · Filed for follow-up' : 'Check the captured details'}</h3>
        <form id="captureForm"><div class="captureFields"></div>
        <div id="scanFlags"></div>
        ${
          filed
            ? '<p>No loan has been approved. The application is on hold.</p><div class="controls"></div>'
            : '<label class="confirmScan"><input required type="checkbox"> I checked the ID and amounts. File for follow-up.</label><button class="primary" type="submit">Verify and file</button>'
        }</form>`;
      const form = box.querySelector('form');
      const flags = box.querySelector('#scanFlags');
      function flag() {
        const v = file.values;
        const checks = outstanding(v);
        flags.innerHTML = '';
        if (matches(v)) {
          const match = document.createElement('p');
          match.textContent = 'Matched · Name and ID agree on both pages';
          flags.append(match);
        }
        for (const item of checks) {
          const line = document.createElement('p');
          line.className = 'checkItem';
          line.textContent = item;
          flags.append(line);
        }
      }
      for (const [id, label] of Object.entries(fields)) {
        const wrap = document.createElement('label');
        wrap.textContent = label;
        const input = document.createElement('input');
        input.name = id;
        input.value = file.values[id] || '';
        input.required = true;
        input.readOnly = filed;
        if (['year', 'amount', 'fee'].includes(id)) {
          input.inputMode = 'numeric';
          input.pattern = id === 'year' ? '[1-9]' : '[1-9][0-9]{0,7}';
        } else {
          input.maxLength = 70;
          input.pattern = '.*[A-Za-z0-9].*';
        }
        input.onfocus = () => page(id === 'fee' ? 'fees' : 'application');
        input.oninput = () => {
          form.querySelector('[type=checkbox]').checked = false;
          file.values[id] = input.value.trim();
          save(file);
          flag();
        };
        wrap.append(input);
        form.querySelector('.captureFields').append(wrap);
      }
      flag();
      if (filed) downloads(box.querySelector('.controls'));
      if (matchMedia('(max-width:800px)').matches) box.scrollIntoView({ block: 'nearest' });
      form.onsubmit = (e) => {
        e.preventDefault();
        if (filed || file.stage !== 'review') return;
        save({ ...file, stage: 'filed' });
        begin();
      };
    }
    overview();
    if (auto) begin();
  }
  window.intake = {
    mount,
    reset() {
      file = null;
      pending = null;
      sessionStorage.removeItem(key);
    },
  };
})();
