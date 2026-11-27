// Tanggal Napas — the household and its November, in one place.
// A renting couple in Rotterdam: one salary, one freelance income, and a
// month that is comfortably in surplus on paper yet under water for
// three weeks, because the rent leaves before either income arrives.
// Every figure on the site is computed from the transactions below.

export const HOUSEHOLD = {
  name: 'Sari & Jeroen',
  home: 'Kanaalstraat, Rotterdam',
  monthLabel: 'November 2026',
  year: 2026,
  month: 11, // 1-based, for Date()
  daysInMonth: 30,
  openingBalance: 320,
  savingsPerMonth: 500,
};

// kind: 'income' | 'bill' | 'spending' | 'saving'
// Bills and the two incomes carry an editable date on the Tagihan page;
// the weekly food shops are spread spending and keep their dates.
export const TRANSACTIONS = [
  { id: 'rent', day: 3, label: 'Rent — Kanaalstraat flat', amount: -1480, kind: 'bill', category: 'Housing', editable: true },
  { id: 'food1', day: 6, label: 'Groceries — week 1', amount: -140, kind: 'spending', category: 'Food', editable: false },
  { id: 'utilities', day: 9, label: 'Utilities — electricity, gas, water', amount: -210, kind: 'bill', category: 'Utilities', editable: true },
  { id: 'fee', day: 12, label: 'Freelance fee — Studio Brandwerk', amount: 1450, kind: 'income', category: 'Income', editable: true },
  { id: 'food2', day: 13, label: 'Groceries — week 2', amount: -140, kind: 'spending', category: 'Food', editable: false },
  { id: 'insurance', day: 15, label: 'Insurance — health and home', amount: -125, kind: 'bill', category: 'Insurance', editable: true },
  { id: 'childcare', day: 16, label: 'Childcare — De Regenboog', amount: -420, kind: 'bill', category: 'Childcare', editable: true },
  { id: 'food3', day: 20, label: 'Groceries — week 3', amount: -140, kind: 'spending', category: 'Food', editable: false },
  { id: 'loan', day: 22, label: 'Loan repayment — study loan', amount: -260, kind: 'bill', category: 'Loan', editable: true },
  { id: 'salary', day: 25, label: 'Salary — Zorggroep Rotterdam', amount: 3200, kind: 'income', category: 'Income', editable: true },
  { id: 'saving', day: 26, label: 'Transfer to savings', amount: -500, kind: 'saving', category: 'Savings', editable: true },
  { id: 'food4', day: 27, label: 'Groceries — week 4', amount: -140, kind: 'spending', category: 'Food', editable: false },
  { id: 'transport', day: 28, label: 'Transport — RET and OV-chipkaart', amount: -180, kind: 'spending', category: 'Transport', editable: false },
  { id: 'subs', day: 28, label: 'Subscriptions — phone, music, gym', amount: -55, kind: 'bill', category: 'Subscriptions', editable: true },
];

export const eur = (n) => {
  const sign = n < 0 ? '−' : '';
  const abs = Math.abs(Math.round(n));
  return `${sign}€${abs.toLocaleString('en-US')}`;
};
