// Tanggal Napas — the arithmetic of the month. Pure functions over a
// transaction list, shared by the pages and the test suite: running
// balances per day, the shape of the dip, the buffer that would have
// prevented it, and what changes when a date moves.

// Apply date overrides ({ id: newDay }) to a transaction list.
export function withDates(transactions, overrides) {
  return transactions.map((t) => {
    const day = overrides[t.id];
    return day ? { ...t, day } : t;
  });
}

// One row per day: { day, items, net, balance } — balance is the money
// left at the end of that day, starting from the opening balance.
export function dailyBalances(transactions, openingBalance, daysInMonth) {
  const rows = [];
  let balance = openingBalance;
  for (let day = 1; day <= daysInMonth; day += 1) {
    const items = transactions.filter((t) => t.day === day);
    const net = items.reduce((sum, t) => sum + t.amount, 0);
    balance += net;
    rows.push({ day, items, net, balance });
  }
  return rows;
}

export function monthStats(transactions, openingBalance, daysInMonth) {
  const rows = dailyBalances(transactions, openingBalance, daysInMonth);
  const income = transactions.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const outgoings = -transactions.filter((t) => t.amount < 0).reduce((s, t) => s + t.amount, 0);
  let minBalance = openingBalance;
  let minDay = 0;
  for (const row of rows) {
    if (row.balance < minBalance) { minBalance = row.balance; minDay = row.day; }
  }
  const negativeDays = rows.filter((r) => r.balance < 0).length;
  const firstNegative = rows.find((r) => r.balance < 0);
  // The single transaction whose removal would raise the lowest point
  // the most — in practice the big bill that lands inside the dip.
  let culprit = null;
  for (const t of transactions) {
    if (t.amount >= 0) continue;
    const without = monthStatsShallow(transactions.filter((x) => x.id !== t.id), openingBalance, daysInMonth);
    if (!culprit || without > culprit.liftedTo) culprit = { id: t.id, label: t.label, day: t.day, amount: t.amount, liftedTo: without };
  }
  return {
    rows,
    income,
    outgoings,
    surplus: income - outgoings,
    endBalance: openingBalance + income - outgoings,
    minBalance,
    minDay,
    negativeDays,
    firstNegativeDay: firstNegative ? firstNegative.day : null,
    bufferNeeded: Math.max(0, -minBalance),
    culprit,
  };
}

function monthStatsShallow(transactions, openingBalance, daysInMonth) {
  let balance = openingBalance;
  let min = openingBalance;
  for (let day = 1; day <= daysInMonth; day += 1) {
    for (const t of transactions) if (t.day === day) balance += t.amount;
    if (balance < min) min = balance;
  }
  return min;
}

// Spending grouped by category, largest first, savings kept apart from
// consumption so the Pengeluaran page can show both honestly.
export function categoryTotals(transactions) {
  const byCategory = new Map();
  for (const t of transactions) {
    if (t.amount >= 0) continue;
    byCategory.set(t.category, (byCategory.get(t.category) || 0) + -t.amount);
  }
  return [...byCategory.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

// Safe daily spending from a given day until the next income lands,
// after reserving every mandatory bill (bills + saving) due in between.
// Returns { days, perDay, nextIncomeDay } — perDay is 0 when the
// household is already under water before that income.
export function safeDailySpend(transactions, openingBalance, daysInMonth, fromDay) {
  const rows = dailyBalances(transactions, openingBalance, daysInMonth);
  const balanceNow = rows[fromDay - 1].balance;
  const nextIncome = transactions
    .filter((t) => t.amount > 0 && t.day > fromDay)
    .sort((a, b) => a.day - b.day)[0];
  const until = nextIncome ? nextIncome.day : daysInMonth + 1;
  const reserved = transactions
    .filter((t) => t.amount < 0 && (t.kind === 'bill' || t.kind === 'saving') && t.day > fromDay && t.day < until)
    .reduce((s, t) => s - t.amount, 0);
  const free = balanceNow - reserved;
  const days = until - fromDay;
  return {
    days,
    perDay: free > 0 ? Math.floor(free / days) : 0,
    free,
    nextIncomeDay: nextIncome ? nextIncome.day : null,
    balanceNow,
  };
}

// Months of saving needed to build a buffer, at a monthly saving rate.
export function monthsToBuffer(bufferNeeded, alreadySaved, perMonth) {
  const gap = Math.max(0, bufferNeeded - alreadySaved);
  if (gap === 0) return 0;
  if (perMonth <= 0) return Infinity;
  return Math.ceil(gap / perMonth);
}
