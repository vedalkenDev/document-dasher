function answerRegister(question, students, area, cases, hint) {
  const q = question.toLowerCase().replace(/[’']/g, '').replace(/[-‐‑]/g, ' ');
  const selected = selectStudents(question, students, area);
  let { rows, scope, person } = selected;
  const reply = (text, source = 'Bursary register', matches = rows) => ({
    text,
    source: source + ' · ' + scope,
    ids: matches.map((r) => r.id),
  });
  const unknown = (
    text = 'I can’t answer that from these records. Try asking about a student, payments, documents, renewals or funding.',
  ) => ({ text, source: 'Fictional register · 15 March 2026', ids: [] });
  if (
    /\b(joined|tvet|final year|young women|female|male|girls|boys|disabled|disabilities|waiting list|first in|provinces|allowance|this week|landlords?|semester|twice|proof of payment|id copy|acceptance letter|blurry|motivation|age|race|signed their|historical|last updated|applicants?|applications?|duplicates?|rejected|opened|passwords?|failed|last week|graduation|retention|drop out|scholarship eligibility)\b/.test(
      q,
    )
  )
    return unknown();
  if (/\b(except|excluding|outside|not in|other than)\b/.test(q))
    return unknown('Please ask about one area at a time or request a breakdown by area.');
  if (selected.error) return unknown(selected.error);
  if (
    /\b(bank|phone|email|address|contact|gender|age|race|marks?|gpa|graduat\w*|passed|failed|grades?|performance|dropout|password|income|donors?|nsfas|matric|202[0-57-9]|last year|next year|last month|yesterday|forecast|predict|weather)\b/.test(
      q,
    )
  )
    return unknown();
  if (
    /^(please )?(pay |approve |delete |send |change |remove |edit |record |update |transfer |cancel )/.test(
      q,
    )
  )
    return unknown('I can look up records. Open the student’s file to make a practice change.');
  if (!rows.length) return reply('No students match those details.');
  const total = (list, key) => list.reduce((s, r) => s + r[key], 0);
  const cash = (n) => 'R' + Math.round(n).toLocaleString('en-US').replaceAll(',', ' ');
  const count = (n) => n + ' student' + (n === 1 ? '' : 's');
  const names = (list) =>
    list
      .slice(0, 4)
      .map((r) => r.name)
      .join(', ') + (list.length > 4 ? ' and ' + (list.length - 4) + ' more' : '');
  const allAwarded = total(students, 'award');
  const single = person && rows.length === 1 ? rows[0] : null;
  const comparison =
    /\b(by course|by college|by institution|compare|versus|vs|by area|per area|each area|which area|breakdown|across areas|most students)\b/.test(
      q,
    );
  let intent = hint;
  if (/how many.*(paid|payment)/.test(q) && !/overdue|late|unpaid/.test(q)) {
    rows = rows.filter((r) => r.paid > 0);
    return reply(count(rows.length) + ' have received at least one payment.', 'Payment log');
  }
  if (/universities|institutions|which colleges|which courses|what courses|fields of study/.test(q)) {
    const key = /courses|fields/.test(q) ? 'course' : 'institution';
    const groups = Object.groupBy(rows, (r) => r[key]);
    return reply(
      Object.entries(groups)
        .map(([name, list]) => name + ' · ' + list.length)
        .join(' / '),
    );
  }
  if (/renew|expir|review date/.test(q)) intent = 'renewal';
  else if (
    /document|paperwork|forms?\b|latest results|registration|results statement|latest results|files? (missing|incomplete)/.test(
      q,
    )
  )
    intent = 'document';
  else if (
    /overdue|unpaid invoices?|invoices? (are |still )*unpaid|past due|late payments?|payments? (are )?late|still waiting|awaiting payment|hasnt been paid|not been paid|behind on payments/.test(
      q,
    )
  )
    intent = 'payment';
  else if (
    /follow up|attention|open cases|outstanding issues|need help|action required|unresolved/.test(q)
  )
    intent = 'followup';
  else if (/up to date|complete file|cleared|no issues/.test(q)) intent = 'clear';
  else if (
    /unpaid|outstanding (fee )?balance|remaining balance|still owed|still committed|still owe|left to pay/.test(
      q,
    )
  )
    intent = 'balance';
  else if (/needs? to be paid|waiting for.*money|awaiting.*funds/.test(q)) intent = 'payment';
  else if (/paid|disburs|spent|transferred/.test(q)) intent = 'paid';
  else if (
    /whats left|how much is left|budget|unallocated|uncommitted|available|funding is left|money is left|funds? (left|remaining)/.test(
      q,
    )
  )
    intent = 'budget';
  else if (
    /(how much|total|average|largest|highest|smallest|lowest|value|amount).*(awards?|committed|allocated|bursar|funding|sponsor)|award amount|funding by area/.test(
      q,
    )
  )
    intent = 'award';
  else if (single) intent = 'profile';
  else if (/how many|show me|list/.test(q) && scope !== 'All areas' && (!hint || hint === 'unsupported'))
    intent = 'coverage';
  else if (
    /\b(how many|list|show|which|who|count|number of)\b/.test(q) &&
    /student|sponsor|support|funded|bursar|beneficiar|recipient|enrolled|studying|study/.test(q)
  )
    intent = 'coverage';
  else if (comparison || /^(umlazi|chatsworth|phoenix|durban)\??$/.test(q)) intent = 'coverage';
  if (intent === 'budget') {
    if (person)
      return unknown('There is one programme budget. Ask for this student’s award or unpaid balance.');
    return {
      text:
        cash(bursaryLimit - allAwarded) +
        ' is available for new awards. Signed awards account for ' +
        cash(allAwarded) +
        ' of the R1 200 000 budget. There are no separate area budgets.',
      source: 'Annual budget and signed awards · All areas',
      ids: [],
    };
  }
  const statuses = {
    payment: ['overdue payment', 'Payment log'],
    document: ['missing document', 'Document checklist'],
    renewal: ['renewal review', 'Award letters'],
    followup: ['open case', 'Follow-up register'],
    clear: ['up-to-date file', 'Bursary register'],
  };
  if (Object.hasOwn(statuses, intent)) {
    const [title, source] = statuses[intent];
    rows = rows.filter((r) => (intent === 'followup' ? r.status !== 'clear' : r.status === intent));
    if (intent === 'document' && /registration|results statement|latest results/.test(q))
      rows = rows.filter((r) => (q.includes('registration') ? r.id === 'UM-021' : r.id === 'CH-007'));
    if (intent === 'payment' && /tuition|housing|accommodation/.test(q))
      rows = rows.filter((r) => (q.includes('tuition') ? r.id === 'UM-014' : r.id === 'CH-003'));
    if (!rows.length) return reply('0 students match this check (' + title + ').', source);
    if (!comparison) {
      const details = rows.map((r) => {
        if (r.status === 'clear') return r.name;
        const c = cases[r.id];
        if (r.status === 'payment') return r.name + ' (' + cash(c.amount) + ', due ' + c.due + ')';
        if (r.status === 'renewal') return r.name + ' (review by ' + c.item + ')';
        return r.name + ' (' + c.item.toLowerCase() + ')';
      });
      let text = rows.length + ' ' + title + (rows.length === 1 ? '' : 's');
      if (intent === 'payment')
        text += ' totalling ' + cash(rows.reduce((n, r) => n + cases[r.id].amount, 0));
      return reply(text + '. ' + (intent === 'clear' ? names(rows) : details.join(', ')) + '.', source);
    }
  }
  if (intent === 'profile') {
    const r = single;
    const extra =
      r.status === 'payment'
        ? ' Payment overdue for ' +
          cash(cases[r.id].amount) +
          '.' +
          (r.id === 'UM-014'
            ? r.corrected
              ? ' The register now matches the invoice.'
              : ' The register shows R8 500 instead of R5 800.'
            : '')
        : r.status === 'clear'
          ? ' No follow-up is due.'
          : ' Check ' + cases[r.id].item + '.';
    return reply(
      r.name +
        ' (' +
        r.id +
        ') studies ' +
        r.course +
        ' at ' +
        r.institution +
        ', year ' +
        r.year +
        '. Award ' +
        cash(r.award) +
        ', paid ' +
        cash(r.paid) +
        '.' +
        extra,
      'Register and payment log',
    );
  }
  const value = (r) => (intent === 'balance' ? r.award - r.paid : r[intent]);
  const financial = ['award', 'paid', 'balance'].includes(intent);
  if (!financial && intent !== 'coverage' && !Object.hasOwn(statuses, intent)) return unknown();
  const metric = { award: 'awarded', paid: 'paid to date', balance: 'still committed' }[intent];
  const summary = (list) =>
    financial
      ? cash(list.reduce((n, r) => n + value(r), 0) / (/average|mean/.test(q) ? list.length : 1)) +
        ' ' +
        metric
      : count(list.length);
  const source = financial
    ? 'Award register and payment log'
    : statuses[intent]?.[1] || 'Bursary register';
  if (comparison) {
    const key = /by (course|college|institution)/.test(q)
      ? q.includes('course')
        ? 'course'
        : 'institution'
      : 'area';
    const groups = Object.groupBy(rows, (r) => r[key]);
    return reply(
      Object.entries(groups)
        .sort((a, b) => b[1].length - a[1].length)
        .map(([name, list]) => name + ' · ' + summary(list))
        .join(' / '),
      source,
    );
  }
  if (financial) {
    if (/highest|largest|lowest|smallest/.test(q)) {
      const best = (/lowest|smallest/.test(q) ? Math.min : Math.max)(...rows.map(value));
      rows = rows.filter((r) => value(r) === best);
      return reply(names(rows) + ' · ' + cash(best) + ' ' + metric + ' each.', source);
    }
    return reply(
      (single ? single.name + ' · ' : '') +
        summary(rows) +
        (/average|mean/.test(q) ? ' per student' : '') +
        ' across ' +
        count(rows.length) +
        '.',
      source,
    );
  }
  return reply(count(rows.length) + '. ' + names(rows) + '.');
}
