(() => {
  const key = 'iqraa.loans.2026-03';
  const actions = new Set(JSON.parse(sessionStorage.getItem(key) || '[]'));
  const rand = (n) => 'R' + n.toLocaleString('en-US').replaceAll(',', ' ');
  const files = programme.applications;
  const checks = [
    'Paper form and supporting documents received',
    'South African citizenship, financial need and academic record checked',
    'Entry requirements and institution accreditation checked',
    'Other debts and ability to repay assessed',
    'Applicant and guarantor credit checks complete',
    'Student agrees to participate in mentoring if required',
  ];

  function save() {
    sessionStorage.setItem(key, JSON.stringify([...actions]));
  }

  function ledger() {
    return records().map(({ id, name, paid, award, plan }) => {
      const repaid = actions.has(id) ? plan.scheduled : plan.received;
      return {
        id,
        name,
        advanced: paid,
        ceiling: award,
        ...plan,
        repaid,
        due: plan.scheduled - repaid,
        balance: paid - repaid,
      };
    });
  }

  function summary() {
    const totals = { advanced: 0, repaid: 0, balance: 0, due: 0, overdueCount: 0 };
    for (const row of ledger()) {
      for (const field of ['advanced', 'repaid', 'balance', 'due']) totals[field] += row[field];
      if (row.due) totals.overdueCount++;
    }
    return totals;
  }

  function applications(root) {
    root.insertAdjacentHTML(
      'beforeend',
      `
      <p>Iqraa Trust requires the form and supporting papers by post or hand delivery. Students reapply each year. These practice files are separate from the funded register. Sending a file for review does not approve a loan.</p>
      <div class="loan-files"></div>`,
    );
    for (const file of files) {
      const card = document.createElement('article');
      card.innerHTML = `
        <small>${file.type} · ${file.id}</small>
        <h3>${file.name}</h3>
        <p>${file.course} · ${rand(file.amount)} requested</p>
        ${checks.map((label, i) => `<label><input type="checkbox" value="${file.id}-${i}"> ${label}</label>`).join('')}
        <p role="status"></p>
        <button type="button" class="primary" data-send="${file.id}">Send for decision</button>`;
      root.querySelector('.loan-files').append(card);
      const inputs = [...card.querySelectorAll('input')];
      const send = card.querySelector('button');
      function update() {
        const sent = actions.has(file.id);
        for (const input of inputs) {
          input.checked = actions.has(input.value);
          input.disabled = sent;
        }
        const remaining = inputs.filter((input) => !input.checked).length;
        send.disabled = sent || remaining > 0;
        card.querySelector('[role=status]').textContent = sent
          ? 'Sent for decision · Awaiting review'
          : remaining
            ? `${remaining} of ${checks.length} checks left`
            : 'Ready for decision';
      }
      card.onchange = ({ target }) => {
        if (target.checked) actions.add(target.value);
        else actions.delete(target.value);
        save();
        update();
      };
      send.onclick = () => {
        actions.add(file.id);
        save();
        update();
      };
      update();
    }
  }

  function repayments(root) {
    root.insertAdjacentHTML(
      'beforeend',
      `
      <p>These sample interest-free loans cover one funded year. The balance is the amount advanced less repayments.
      The sample agreements set 12 monthly payments starting in January 2026 or after studies. The last payment includes any rounding difference.
      Later advances increase the balance without changing past instalments. Only missed payments count as overdue.</p>
      <div id="loanTotals"></div>
      <div class="loan-tools">
        <input type="search" id="loanSearch" aria-label="Search by name or ID" placeholder="Search by name or ID">
        <label><input type="checkbox" id="loanArrears"> In arrears only</label>
        <span id="loanCount"></span>
      </div>
      <p id="loanFeedback" role="status"></p>
      <div id="loanRows"></div>`,
    );
    const search = root.querySelector('#loanSearch');
    const arrears = root.querySelector('#loanArrears');
    const rows = root.querySelector('#loanRows');
    function refresh() {
      const totals = summary();
      root.querySelector('#loanTotals').innerHTML = [
        ['Advanced', totals.advanced],
        ['Repaid', totals.repaid],
        ['Balance', totals.balance],
        [`Overdue · ${totals.overdueCount} in arrears`, totals.due],
      ]
        .map(([label, amount]) => `<div><small>${label}</small><strong>${rand(amount)}</strong></div>`)
        .join('');
      const term = search.value.trim().toLowerCase();
      const visible = ledger().filter(
        (r) => (!arrears.checked || r.due) && `${r.name} ${r.id}`.toLowerCase().includes(term),
      );
      root.querySelector('#loanCount').textContent = `${visible.length} of ${register.length} loans`;
      rows.innerHTML =
        visible
          .map(
            (r) => `
        <article data-loan="${r.id}">
          <div><strong>${r.name}</strong><small>${r.id} · Ceiling ${rand(r.ceiling)}</small></div>
          <div><small>${r.studyingPayments ? 'While studying' : 'After studies'}</small>${rand(r.monthly)} monthly</div>
          <div><small>Advanced</small>${rand(r.advanced)}</div>
          <div><small>Repaid</small>${rand(r.repaid)}</div>
          <div><small>Balance</small>${rand(r.balance)}</div>
          <div>${
            r.due
              ? `<small>Overdue since 1 March</small>
            <button type="button" data-repay="${r.id}" aria-label="Record ${rand(r.due)} repayment for ${r.name}">Record ${rand(r.due)} repayment</button>`
              : actions.has(r.id)
                ? 'March payment recorded'
                : r.studyingPayments
                  ? 'Up to date'
                  : 'Not yet due'
          }</div>
        </article>`,
          )
          .join('') || '<p>No loans match these filters.</p>';
    }
    search.oninput = arrears.onchange = refresh;
    rows.onclick = ({ target }) => {
      const row = ledger().find((r) => r.id === target.dataset.repay);
      if (!row?.due) return;
      actions.add(row.id);
      save();
      refresh();
      const feedback = root.querySelector('#loanFeedback');
      feedback.textContent = `Recorded ${rand(row.due)} for ${row.name} against the missed March instalment. Balance ${rand(row.balance - row.due)}.`;
      feedback.tabIndex = -1;
      feedback.focus();
    };
    refresh();
  }

  function render(view, scan = false) {
    const root = document.getElementById('loanView');
    root.innerHTML = `<h2>${view === 'applications' ? 'Loan applications' : 'Loan repayments'}</h2>
      <p><small>15 March 2026 · Fictional figures and office workflow. Actions only affect this demo session.</small></p>`;
    if (view === 'applications') {
      applications(root);
      intake.mount(root, scan);
    } else repayments(root);
  }

  window.loans = {
    render,
    summary,
    ledger,
    reset() {
      intake.reset();
      actions.clear();
      sessionStorage.removeItem(key);
    },
  };
})();
