// Tanggal Napas — pages and interactions. One state object holds the
// date overrides; every page recomputes from model.js, so an edit on
// the Tagihan page moves the calendar, the warnings, the buffer and
// the scenarios at once. Nothing is fetched; all state is local.

import { HOUSEHOLD, TRANSACTIONS, eur } from './data.js';
import { withDates, dailyBalances, monthStats, categoryTotals, safeDailySpend, monthsToBuffer } from './model.js';

const state = {
  overrides: {}, // transaction id -> new day, from the Tagihan editors
  scenario: 'ontime', // skenario page selection
  pickedDay: 3, // calendar day detail
  savingPerMonth: HOUSEHOLD.savingsPerMonth,
};

const SCENARIOS = {
  ontime: { label: 'Semua tepat waktu', overrides: {} },
  fee7: { label: 'Honor terlambat 7 hari', overrides: { fee: 19 } },
  fee14: { label: 'Honor terlambat 14 hari', overrides: { fee: 26 } },
  rent26: { label: 'Sewa pindah ke tanggal 26', overrides: { rent: 26 } },
};

function tx(overrides = state.overrides) {
  return withDates(TRANSACTIONS, overrides);
}

function stats(overrides) {
  return monthStats(tx(overrides), HOUSEHOLD.openingBalance, HOUSEHOLD.daysInMonth);
}

const view = document.getElementById('view');

function money(n, signed = false) {
  if (signed && n > 0) return `+${eur(n)}`;
  return eur(n);
}

/* ---------------- Kalender ---------------- */

function balanceChart(rows) {
  const W = 980; const H = 240; const padL = 64; const padR = 10; const padT = 14; const padB = 26;
  const min = Math.min(0, ...rows.map((r) => r.balance));
  const max = Math.max(0, ...rows.map((r) => r.balance));
  const x = (day) => padL + ((day - 1) / (rows.length - 1)) * (W - padL - padR);
  const y = (v) => padT + ((max - v) / (max - min)) * (H - padT - padB);
  const pts = rows.map((r) => `${x(r.day).toFixed(1)},${y(r.balance).toFixed(1)}`).join(' ');
  const zeroY = y(0).toFixed(1);
  const area = `${padL},${zeroY} ${pts} ${x(rows.length).toFixed(1)},${zeroY}`;
  return `<figure class="chart">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Balance line across the month">
      <polygon points="${area}" fill="#b3402a" opacity="0.13"></polygon>
      <line x1="${padL}" y1="${zeroY}" x2="${W - padR}" y2="${zeroY}" stroke="#b3402a" stroke-width="1.5" stroke-dasharray="5 4"></line>
      <polyline points="${pts}" fill="none" stroke="#1d2a4a" stroke-width="2.5"></polyline>
      <text x="6" y="${Number(zeroY) + 4}" font-size="12" fill="#b3402a" font-family="monospace">€0</text>
      <text x="6" y="${y(max) + 4}" font-size="12" fill="#46536e" font-family="monospace">${eur(max)}</text>
      <text x="6" y="${y(min) + 4}" font-size="12" fill="#46536e" font-family="monospace">${eur(min)}</text>
      <text x="${padL}" y="${H - 6}" font-size="12" fill="#46536e" font-family="monospace">1 Nov</text>
      <text x="${W - padR - 34}" y="${H - 6}" font-size="12" fill="#46536e" font-family="monospace">30 Nov</text>
    </svg>
    <figcaption>The month's balance, day by day. The dashed line is zero: everything under it is
    money the household does not have yet. The shaded dip lasts from the rent on the 3rd until
    the salary on the 25th.</figcaption>
  </figure>`;
}

function pageKalender() {
  const s = stats();
  const firstWeekday = new Date(HOUSEHOLD.year, HOUSEHOLD.month - 1, 1).getDay(); // 0 = Sunday
  const blanks = (firstWeekday + 6) % 7; // grid starts Monday
  const heads = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="cal-head">${d}</div>`).join('');
  const cells = [];
  for (let i = 0; i < blanks; i += 1) cells.push('<div class="cal-day blank"></div>');
  for (const row of s.rows) {
    const net = row.net === 0 ? '' : `<span class="cal-net ${row.net > 0 ? 'in' : 'out'}">${money(row.net, true)}</span>`;
    cells.push(`<button class="cal-day ${row.balance < 0 ? 'under' : ''}" data-day="${row.day}" aria-pressed="${state.pickedDay === row.day}">
      <span class="d">${row.day} Nov</span><span class="cal-bal">${eur(row.balance)}</span>${net}</button>`);
  }
  const picked = s.rows[state.pickedDay - 1];
  const pickedItems = picked.items.length
    ? picked.items.map((t) => `<li>${t.label} — <span class="num">${money(t.amount, true)}</span></li>`).join('')
    : '<li>Nothing moves on this day.</li>';
  view.innerHTML = `
    <h2>Kalender — ${HOUSEHOLD.monthLabel}</h2>
    <p class="lede">Surplus is a property of the month; shortage is a property of the date.
    This household earns ${eur(s.income)} and spends ${eur(s.outgoings)}, yet spends most of
    November waiting for money that is already counted.</p>
    <div class="stats">
      <div class="stat good"><b>${money(s.surplus, true)}</b><span>surplus over the whole month</span></div>
      <div class="stat bad"><b>${eur(s.minBalance)}</b><span>lowest point — ${s.minDay} November, after the utilities bill</span></div>
      <div class="stat bad"><b>${s.negativeDays} days</b><span>with a balance below zero, from ${s.firstNegativeDay} to 24 November</span></div>
      <div class="stat"><b>${eur(s.endBalance)}</b><span>projected balance on 30 November</span></div>
    </div>
    ${balanceChart(s.rows)}
    <div class="cal">${heads}${cells.join('')}</div>
    <section class="day-detail ${picked.balance < 0 ? 'under' : ''}">
      <h3>${picked.day} November — balance ${eur(picked.balance)}</h3>
      <ul>${pickedItems}</ul>
      ${picked.balance < 0 ? '<p>The account is under water at the end of this day. Nothing about the month is wrong — only the order things happen in.</p>' : ''}
    </section>
    <p>Every warning on this site points at its cause: the dip begins with
    <a href="#/tagihan">the rent on the Tagihan page</a>. Move that date and watch this page change.</p>`;
  view.querySelectorAll('[data-day]').forEach((b) => b.addEventListener('click', () => {
    state.pickedDay = Number(b.dataset.day);
    pageKalender();
  }));
}

/* ---------------- Pengeluaran ---------------- */

function pagePengeluaran() {
  const s = stats();
  const cats = categoryTotals(tx());
  const max = cats[0].total;
  const bars = cats.map((c) => `
    <div class="bar-row"><span>${c.category}</span>
      <div class="bar-track"><div class="bar-fill ${c.total >= 1000 ? 'hot' : ''}" style="width:${(100 * c.total) / max}%"></div></div>
      <span class="num">${eur(c.total)}</span></div>`).join('');
  const rows = [...tx()].filter((t) => t.amount < 0)
    .sort((a, b) => a.day - b.day)
    .map((t) => `<tr><td class="n">${t.day} Nov</td><td>${t.label}</td><td>${t.category}</td><td class="n">${eur(-t.amount)}</td></tr>`).join('');
  view.innerHTML = `
    <h2>Pengeluaran — where the ${eur(s.outgoings)} goes</h2>
    <p class="lede">Nine categories, every euro dated. Housing alone is ${eur(1480)} — 39% of all
    outgoings — and it is the one bill that arrives before any income does, which is why it
    shapes the whole month.</p>
    ${bars}
    <table>
      <tr><th class="n">Date</th><th>Item</th><th>Category</th><th class="n">Amount</th></tr>
      ${rows}
      <tr class="total"><td></td><td>All outgoings</td><td></td><td class="n">${eur(s.outgoings)}</td></tr>
      <tr><td></td><td>Income (fee ${eur(1450)} on the 12th, salary ${eur(3200)} on the 25th)</td><td>Income</td><td class="n">${eur(s.income)}</td></tr>
      <tr class="total"><td></td><td>Surplus</td><td></td><td class="n">${money(s.surplus, true)}</td></tr>
    </table>
    <p>The ${eur(500)} savings transfer is counted as an outgoing on purpose: it leaves the
    current account on the 26th, the day after the salary lands — the one outgoing whose date
    was chosen to sit safely after an income. The rent's date was not chosen at all.</p>`;
}

/* ---------------- Tagihan ---------------- */

function pageTagihan() {
  const s = stats();
  const bills = [...tx()].filter((t) => t.editable)
    .sort((a, b) => a.day - b.day)
    .map((t) => `<tr>
      <td>${t.label}</td><td>${t.category}</td>
      <td class="n">${t.amount > 0 ? money(t.amount, true) : eur(t.amount)}</td>
      <td class="n"><input type="number" min="1" max="30" value="${t.day}" data-edit="${t.id}" aria-label="Day of month for ${t.label}"></td>
    </tr>`).join('');
  const warn = s.minBalance < 0
    ? `<div class="warn">With these dates the balance falls to <strong>${eur(s.minBalance)}</strong>
       on ${s.minDay} November and stays below zero for ${s.negativeDays} days. The bill that digs
       the hole is <strong>${s.culprit.label}</strong> (${eur(s.culprit.amount)} on the ${s.culprit.day}th):
       without it the lowest point would be ${eur(s.culprit.liftedTo)}. Try moving it after the
       25th — or move the fee earlier — and watch the warning shrink.</div>`
    : `<div class="ok">With these dates the balance never goes below zero. The lowest point is
       ${eur(s.minBalance)} — the month works in this order.</div>`;
  view.innerHTML = `
    <h2>Tagihan — every bill has a date, and the date is the budget</h2>
    <p class="lede">These are the month's fixed points: bills, the two incomes, and the savings
    transfer. Change any date and the whole site — calendar, warnings, buffer — recomputes.
    The weekly groceries (${eur(140)} on the 6th, 13th, 20th and 27th) and transport
    (${eur(180)} on the 28th) are spread spending and keep their dates.</p>
    ${warn}
    <table>
      <tr><th>Item</th><th>Category</th><th class="n">Amount</th><th class="n">Day</th></tr>
      ${bills}
    </table>
    <p>Opening balance on 1 November: <span class="num">${eur(HOUSEHOLD.openingBalance)}</span>.
    That is the whole cushion the month starts with — ${eur(1160)} less than the first bill.</p>`;
  view.querySelectorAll('[data-edit]').forEach((input) => input.addEventListener('change', () => {
    const day = Math.min(30, Math.max(1, Math.round(Number(input.value) || 1)));
    state.overrides[input.dataset.edit] = day;
    pageTagihan();
    view.focus();
  }));
}

/* ---------------- Cadangan ---------------- */

function pageCadangan() {
  const s = stats();
  const needed = s.bufferNeeded;
  const have = HOUSEHOLD.openingBalance;
  const months = monthsToBuffer(needed, have, state.savingPerMonth);
  const pct = needed === 0 ? 100 : Math.min(100, Math.round((100 * have) / needed));
  const spend = safeDailySpend(tx(), HOUSEHOLD.openingBalance, HOUSEHOLD.daysInMonth, 1);
  view.innerHTML = `
    <h2>Cadangan — the buffer that makes the dates stop mattering</h2>
    <p class="lede">The fix for a timing problem is not more income — the month already has a
    surplus — it is a cushion that covers the deepest point of the dip, once, and then simply
    stays in the account.</p>
    <div class="stats">
      <div class="stat bad"><b>${eur(needed)}</b><span>buffer needed — the depth of the dip on ${s.minDay} November</span></div>
      <div class="stat"><b>${eur(have)}</b><span>in the account on 1 November</span></div>
      <div class="stat good"><b>${months === Infinity ? '—' : `${months} months`}</b><span>of saving ${eur(state.savingPerMonth)} a month closes the gap</span></div>
    </div>
    <div class="progress" role="img" aria-label="Buffer progress ${pct} percent"><div style="width:${pct}%"></div></div>
    <p>The cushion is <span class="num">${pct}%</span> built. While it is incomplete, the honest
    daily number is not the surplus divided by thirty — it is what can be spent before the next
    income without breaking a bill:</p>
    <div class="stats">
      <div class="stat ${spend.perDay === 0 ? 'bad' : ''}"><b>${eur(spend.perDay)} / day</b><span>safe to spend from 1 November until the fee on ${spend.nextIncomeDay} November, after reserving the bills in between — the balance starts under water, so the true figure is zero until the fee lands</span></div>
    </div>
    <h3>Build it faster or slower</h3>
    <p><label>Save <span class="num" id="save-amt">${eur(state.savingPerMonth)}</span> a month
    <input type="range" id="save-range" min="100" max="900" step="25" value="${state.savingPerMonth}"></label></p>
    <p id="save-out"></p>
    <p>Note what the buffer is not: it is not an emergency fund for a broken boiler. It is the
    month's own money, arrived early. Once it exists, the rent's date stops being a threat and
    the <a href="#/skenario">scenarios</a> mostly stop mattering.</p>`;
  const range = view.querySelector('#save-range');
  const out = view.querySelector('#save-out');
  const paint = () => {
    const m = monthsToBuffer(needed, have, state.savingPerMonth);
    view.querySelector('#save-amt').textContent = eur(state.savingPerMonth);
    out.innerHTML = m === 0
      ? 'The buffer is already complete at this rate.'
      : `At <span class="num">${eur(state.savingPerMonth)}</span> a month the remaining <span class="num">${eur(needed - have)}</span> takes <strong>${m} months</strong> — the dip is fully covered by ${m <= 3 ? 'early next year' : 'later next year'} if nothing else changes.`;
  };
  range.addEventListener('input', () => { state.savingPerMonth = Number(range.value); paint(); });
  paint();
}

/* ---------------- Uji Skenario ---------------- */

function pageSkenario() {
  const buttons = Object.entries(SCENARIOS).map(([key, sc]) =>
    `<button class="btn" data-scenario="${key}" aria-pressed="${state.scenario === key}">${sc.label}</button>`).join('');
  const merged = { ...state.overrides, ...SCENARIOS[state.scenario].overrides };
  const s = stats(merged);
  const base = stats();
  const row = (label, a, b) => `<tr><td>${label}</td><td class="n">${a}</td><td class="n">${b}</td></tr>`;
  view.innerHTML = `
    <h2>Uji Skenario — what if the dates move?</h2>
    <p class="lede">Freelance fees slip; landlords sometimes agree to a new date. Each scenario
    below re-runs the whole month with one change, against the plan as it stands. (Any dates you
    changed on the Tagihan page are kept; the scenario's own change wins where they overlap.)</p>
    <p>${buttons}</p>
    <table>
      <tr><th></th><th class="n">As planned</th><th class="n">${SCENARIOS[state.scenario].label}</th></tr>
      ${row('Lowest balance', eur(base.minBalance), eur(s.minBalance))}
      ${row('Day of the lowest point', `${base.minDay} Nov`, `${s.minDay} Nov`)}
      ${row('Days below zero', `${base.negativeDays}`, `${s.negativeDays}`)}
      ${row('Buffer needed', eur(base.bufferNeeded), eur(s.bufferNeeded))}
      ${row('Balance on 30 November', eur(base.endBalance), eur(s.endBalance))}
    </table>
    ${state.scenario === 'fee14' ? `<div class="warn">A fee that slips to the 26th collides with the salary week: the dip deepens to ${eur(s.minBalance)} and the household spends ${s.negativeDays} days under water. This is the scenario the <a href="#/cadangan">buffer</a> exists for.</div>` : ''}
    ${state.scenario === 'rent26' ? `<div class="ok">Moving the rent to the 26th — the day after the salary — removes the dip almost entirely: lowest point ${eur(s.minBalance)}. One phone call to the landlord is worth more than any budgeting app feature; the catch is that rent dates are rarely negotiable, which is exactly why the buffer matters.</div>` : ''}
    ${state.scenario === 'ontime' ? '<p>This is the plan itself: a good month on paper, a hard month in the calendar. Pick a scenario above to test it.</p>' : ''}
    <p>The end balance never changes in any scenario — ${eur(s.endBalance)} — because timing is
    not amount. That is the whole lesson of this site, in one table.</p>`;
  view.querySelectorAll('[data-scenario]').forEach((b) => b.addEventListener('click', () => {
    state.scenario = b.dataset.scenario;
    pageSkenario();
  }));
}

/* ---------------- Router ---------------- */

const PAGES = {
  kalender: pageKalender,
  pengeluaran: pagePengeluaran,
  tagihan: pageTagihan,
  cadangan: pageCadangan,
  skenario: pageSkenario,
};

function route() {
  const name = (location.hash.replace('#/', '') || 'kalender').split('?')[0];
  const page = PAGES[name] || pageKalender;
  document.querySelectorAll('.tabs a').forEach((a) => {
    if (a.dataset.route === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  page();
}

window.addEventListener('hashchange', route);
route();
