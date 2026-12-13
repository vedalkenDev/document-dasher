const bursaryLimit = 1200000;
const overheads = [
  { item: 'Programme staff', limit: 80000, spent: 18000, forecast: 80000 },
  { item: 'Travel and student visits', limit: 24000, spent: 7200, forecast: 28500 },
  { item: 'Systems and reporting', limit: 16000, spent: 3500, forecast: 15000 },
];
function boardFigures(rows) {
  const total = (items, key) => items.reduce((n, r) => n + r[key], 0);
  const limit = total(overheads, 'limit'),
    cost = total(overheads, 'spent'),
    forecast = total(overheads, 'forecast');
  const signed = total(rows, 'award'),
    paid = total(rows, 'paid');
  const open = rows.filter((r) => r.status !== 'clear');
  const late = open.filter((r) => r.status === 'payment');
  return {
    limit,
    cost,
    forecast,
    signed,
    paid,
    open: open.length,
    overdue: late.length,
    due: late.reduce((n, r) => n + cases[r.id].amount, 0),
    docs: open.filter((r) => r.status === 'document').length,
    renewals: open.filter((r) => r.status === 'renewal').length,
    mismatch: rows.some((r) => r.id === 'UM-014' && !r.corrected),
  };
}
function governanceAnswer(q, rows) {
  const f = boardFigures(rows);
  const over = money(f.forecast - f.limit);
  const source = 'Illustrative board report · All areas';
  const answer = (text) => ({ text, source, ids: [] });
  if (/\b(actual|real|official)\b.*\b(iqraa|trust)\b|iqraa.*(real|actual|official)/.test(q))
    return answer(
      'I only have fictional practice records. I can’t report Iqraa Trust’s actual spending or student numbers.',
    );
  if (
    /cost per student|per (student|recipient)|average cost/.test(q) &&
    /cost|admin|operat|overhead/.test(q)
  ) {
    return answer(
      'Forecast operating cost per student is ' +
        money(Math.round(f.forecast / rows.length)) +
        '. Including signed awards, the forecast is ' +
        money(Math.round((f.signed + f.forecast) / rows.length)) +
        ' per student.',
    );
  }
  if (
    /board|trustee|oversight|variance|over budget|overspend|overrun|financial risk/.test(q) &&
    !/who (approves|authorises|checks)/.test(q)
  ) {
    return answer(
      'Operating costs are forecast to exceed the limit by ' +
        over +
        '. Travel is R4 500 over plan. Trustees should request a revised travel plan. ' +
        f.overdue +
        ' overdue payments total ' +
        money(f.due) +
        '. ' +
        (f.mismatch ? 'One amount still needs verification.' : 'All flagged amounts have been checked.'),
    );
  }
  if (/authoris|approv|controls?|segregation|sign off|release funds/.test(q)) {
    return answer(
      'In this example, programme staff check evidence, finance reconciles invoices and a separate signatory authorises transfers. Trustees decide on budget changes. The demo cannot release funds.',
    );
  }
  if (
    /overall budget|total programme|combined budget|total budget|including (admin|operating)/.test(q)
  ) {
    return answer(
      money(bursaryLimit + f.limit) +
        ' in total. The board set aside ' +
        money(bursaryLimit) +
        ' for bursaries and ' +
        money(f.limit) +
        ' for operating costs. They are tracked separately.',
    );
  }
  const line = overheads.find(
    (r) =>
      (q.includes(r.item.split(' ')[0].toLowerCase()) && r.item !== 'Programme staff') ||
      (r.item === 'Programme staff' && /staff cost|salary|salaries|payroll/.test(q)),
  );
  if (line)
    return answer(
      line.item +
        ' has a budget of ' +
        money(line.limit) +
        '. Spend to date is ' +
        money(line.spent) +
        ' and the year-end forecast is ' +
        money(line.forecast) +
        '.',
    );
  if (/overhead|operating|operational cost|admin|costing|running cost/.test(q)) {
    return answer(
      'Operating budget ' +
        money(f.limit) +
        '. Spent so far ' +
        money(f.cost) +
        '. The year-end forecast is ' +
        money(f.forecast) +
        ', which is ' +
        over +
        ' over budget.',
    );
  }
}
function renderBoard() {
  const f = boardFigures(records());
  const variance = (n) => (n === 0 ? 'On plan' : money(Math.abs(n)) + (n > 0 ? ' over' : ' under'));
  const row = (r) =>
    `<tr><th scope="row">${r.item}</th><td>${money(r.limit)}</td><td>${money(r.spent)}</td><td>${money(r.forecast)}</td><td>${variance(r.forecast - r.limit)}</td></tr>`;
  $('boardContent').innerHTML = `
    <div class="decision"><h2>Decision requested</h2>
    <p>Ask management for a revised travel plan before approving more visits. Travel is forecast to exceed its budget by R4 500. Savings on systems bring the overall operating shortfall to <b>${money(f.forecast - f.limit)}</b>.</p>
    <p>The ${money(bursaryLimit - f.signed)} available for new awards is reserved for bursaries. Any change of purpose requires a separate review of donor terms and trustee approval in this example.</p></div>
    <div class="boardGrid"><div class="panel"><h2>Bursary commitments</h2>
    ${facts([
      ['Annual allocation', money(bursaryLimit)],
      ['Signed awards', money(f.signed)],
      ['Paid to date', money(f.paid)],
      ['Committed but unpaid', money(f.signed - f.paid)],
      ['Available for new awards', money(bursaryLimit - f.signed)],
    ])}</div>
    <div class="panel"><h2>Open cases</h2>${facts([
      ['Students supported', register.length],
      ['Payments past due', f.overdue + ' totalling ' + money(f.due)],
      ['Missing documents', f.docs],
      ['Renewal reviews due', f.renewals],
      ['Unverified amounts', Number(f.mismatch)],
    ])}</div></div>
    <div class="panel"><h2>Operating costs</h2><p>The annual programme budget is ${money(bursaryLimit + f.limit)}, including ${money(f.limit)} for operations. The forecast includes amounts already spent.</p>
    <div class="tablewrap" role="region" aria-label="Annual cost comparison" tabindex="0"><table><thead><tr><th>Cost</th><th>Budget</th><th>Spent to date</th><th>Year-end forecast</th><th>Variance</th></tr></thead><tbody>
    ${overheads.map(row).join('')}</tbody><tfoot>${row({ item: 'Total', limit: f.limit, spent: f.cost, forecast: f.forecast })}</tfoot></table></div></div>
    <div class="panel"><h2>Who checks what?</h2>
    <p><b>Programme staff</b> check registration and award letters. <b>Finance</b> reconciles invoices and records transfers after a separate signatory approves them.</p>
    <p><b>Management</b> explains variances and reports overdue items. <b>Trustees</b> review exceptions, record conflicts of interest and minute budget decisions.</p></div>`;
}
function viewBoard(show) {
  $('board').hidden = !show;
  $('workspace').hidden = show;
  $('boardTab').setAttribute('aria-pressed', String(show));
  $('staffTab').setAttribute('aria-pressed', String(!show));
  $('tools').hidden = show;
  $('pageTitle').textContent = show ? 'Board report' : 'Bursary dashboard';
  if (show) renderBoard();
}
