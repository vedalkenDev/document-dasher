const historyKey = 'dasher.durban.v3';
const loadActions = () => JSON.parse(sessionStorage.getItem(historyKey) || '[]');
function loanRecords(historyLog) {
  return register.map((r) => {
    const events = historyLog.filter((e) => e.id === r.id).map((e) => e.action);
    const done = events.includes(r.issue);
    return {
      ...r,
      status: done || !r.issue ? 'clear' : r.issue,
      corrected: events.includes('correct'),
      held: events.includes('hold'),
      paid: r.paid + (events.includes('payment') ? programme.cases[r.id].amount : 0),
    };
  });
}
