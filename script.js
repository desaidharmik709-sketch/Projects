/* ══════════════════════════════════════════════
   script.js — Calcy Multi-Calculator Logic
══════════════════════════════════════════════ */

/* ─────────────────────────────────────────────
   TAB SWITCHING
───────────────────────────────────────────── */
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.calc-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    const panel = document.getElementById('panel-' + tab.dataset.calc);
    if (panel) { panel.classList.add('active'); }
  });
});


/* ══════════════════════════════════════════════
   STANDARD CALCULATOR
══════════════════════════════════════════════ */
const std = {
  cur: '0', prev: null, op: null, fresh: false, hist: ''
};

const stdExpr    = document.getElementById('std-expr');
const stdLive    = document.getElementById('std-live');
const stdHistory = document.getElementById('std-history');
const stdClear   = document.getElementById('std-clear');

function stdUpdate(anim = true) {
  const len = std.cur.replace(/[.\-]/g, '').length;
  stdExpr.classList.remove('shrink','tiny');
  if (len > 9) stdExpr.classList.add('tiny');
  else if (len > 6) stdExpr.classList.add('shrink');
  stdExpr.textContent = std.cur;
  stdHistory.textContent = std.hist;
  if (anim) {
    stdExpr.classList.remove('num-anim');
    void stdExpr.offsetWidth;
    stdExpr.classList.add('num-anim');
  }
}

function stdCompute(a, op, b) {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? null : a / b;
  }
}

function fmtNum(n) {
  const p = parseFloat(parseFloat(n).toPrecision(10));
  return isNaN(p) ? 'Error' : String(p);
}

function stdLiveCalc() {
  if (std.op && std.prev !== null && !std.fresh) {
    const res = stdCompute(parseFloat(std.prev), std.op, parseFloat(std.cur));
    stdLive.textContent = (res !== null && !isNaN(res)) ? '= ' + fmtNum(res) : '';
  } else { stdLive.textContent = ''; }
}

function stdHighlight(op) {
  document.querySelectorAll('.sb-op').forEach(b => b.classList.toggle('active', b.dataset.value === op));
}
function stdClearHighlight() {
  document.querySelectorAll('.sb-op').forEach(b => b.classList.remove('active'));
}

function popBtn(btn) {
  btn.classList.remove('pop-anim');
  void btn.offsetWidth;
  btn.classList.add('pop-anim');
}

const stdActions = {
  num(v, btn) {
    if (std.fresh) { std.cur = v; std.fresh = false; }
    else std.cur = std.cur === '0' ? v : std.cur + v;
    stdUpdate();
    stdLiveCalc();
    stdClear.textContent = 'C';
  },
  dot(_, btn) {
    if (std.fresh) { std.cur = '0'; std.fresh = false; }
    if (!std.cur.includes('.')) std.cur += '.';
    stdUpdate();
  },
  op(v, btn) {
    if (std.op && !std.fresh && std.prev !== null) {
      const res = stdCompute(parseFloat(std.prev), std.op, parseFloat(std.cur));
      if (res === null) { stdExpr.textContent = 'Err'; return; }
      std.cur = fmtNum(res);
      std.fresh = true;
    }
    std.prev = std.cur; std.op = v; std.fresh = true;
    std.hist = std.prev + ' ' + v;
    stdHighlight(v);
    stdUpdate(false);
    stdLive.textContent = '';
  },
  equals(_, btn) {
    if (!std.op || std.prev === null) return;
    const res = stdCompute(parseFloat(std.prev), std.op, parseFloat(std.cur));
    if (res === null) { std.cur = 'Error'; std.hist = ''; }
    else {
      std.hist = std.prev + ' ' + std.op + ' ' + std.cur + ' =';
      std.cur  = fmtNum(res);
      stdExpr.classList.remove('result-anim');
      void stdExpr.offsetWidth;
      stdExpr.classList.add('result-anim');
    }
    std.prev = null; std.op = null; std.fresh = true;
    stdLive.textContent = '';
    stdClearHighlight();
    stdUpdate(false);
    stdClear.textContent = 'AC';
  },
  clear(_, btn) {
    if (std.cur !== '0' && !std.fresh) { std.cur = '0'; stdClear.textContent = 'AC'; }
    else { Object.assign(std, { cur:'0', prev:null, op:null, fresh:false, hist:'' }); stdLive.textContent=''; stdClearHighlight(); stdClear.textContent='AC'; }
    stdUpdate();
  },
  sign(_, btn) {
    const n = parseFloat(std.cur);
    if (!isNaN(n) && n !== 0) { std.cur = fmtNum(-n); stdUpdate(); stdLiveCalc(); }
  },
  percent(_, btn) {
    const n = parseFloat(std.cur);
    if (!isNaN(n)) { std.cur = fmtNum(n/100); stdUpdate(); stdLiveCalc(); }
  }
};

document.querySelectorAll('.sb').forEach(btn => {
  btn.addEventListener('click', () => {
    popBtn(btn);
    const a = btn.dataset.action;
    if (stdActions[a]) stdActions[a](btn.dataset.value, btn);
  });
});

// Keyboard
const keyMap = {
  '0':'num','1':'num','2':'num','3':'num','4':'num','5':'num','6':'num','7':'num','8':'num','9':'num',
  '+': ['+','op'], '-': ['−','op'], '*': ['×','op'], '/': ['÷','op'],
  'Enter':'equals', '=':'equals', '.':'dot', '%':'percent', 'Escape':'clear'
};
document.addEventListener('keydown', e => {
  const m = keyMap[e.key];
  if (!m) return;
  e.preventDefault();
  if (e.key === 'Backspace') {
    if (std.cur.length > 1 && !std.fresh) std.cur = std.cur.slice(0,-1);
    else std.cur = '0';
    stdUpdate(); stdLiveCalc(); return;
  }
  const [val, action] = Array.isArray(m) ? m : [e.key, m];
  if (stdActions[action]) stdActions[action](val, null);
});

stdUpdate(false);


/* ══════════════════════════════════════════════
   CURRENCY CALCULATOR
══════════════════════════════════════════════ */

// Comprehensive currency list with approximate fixed rates (vs USD)
const CURRENCIES = {
  USD:{name:'US Dollar',symbol:'$',rate:1},
  EUR:{name:'Euro',symbol:'€',rate:0.92},
  GBP:{name:'British Pound',symbol:'£',rate:0.79},
  INR:{name:'Indian Rupee',symbol:'₹',rate:92.75},
  CAD:{name:'Canadian Dollar',symbol:'CA$',rate:1.36},
  AUD:{name:'Australian Dollar',symbol:'A$',rate:1.53},
   AED:{name:'UAE Dirham',symbol:'د.إ',rate:3.67},
  SAR:{name:'Saudi Riyal',symbol:'SR',rate:3.75},
  KRW:{name:'South Korean Won',symbol:'₩',rate:1325},
   NZD:{name:'New Zealand Dollar',symbol:'NZ$',rate:1.63},
 };

const fromSel = document.getElementById('cur-from');
const toSel   = document.getElementById('cur-to');

Object.entries(CURRENCIES).forEach(([code, info]) => {
  [fromSel, toSel].forEach(sel => {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = `${code} — ${info.name}`;
    sel.appendChild(opt);
  });
});
fromSel.value = 'USD';
toSel.value   = 'INR';

document.getElementById('cur-swap').addEventListener('click', () => {
  const t = fromSel.value;
  fromSel.value = toSel.value;
  toSel.value   = t;
});

function convertCurrency() {
  const amt  = parseFloat(document.getElementById('cur-amount').value);
  const from = fromSel.value;
  const to   = toSel.value;
  if (isNaN(amt) || amt < 0) { alert('Enter a valid amount'); return; }

  const inUSD  = amt / CURRENCIES[from].rate;
  const result = inUSD * CURRENCIES[to].rate;
  const rate   = CURRENCIES[to].rate / CURRENCIES[from].rate;

  const box = document.getElementById('cur-result');
  box.style.display = 'block';
  document.getElementById('cur-res-main').textContent =
    CURRENCIES[to].symbol + ' ' + result.toLocaleString('en', {minimumFractionDigits:2, maximumFractionDigits:4});
  document.getElementById('cur-res-sub').textContent =
    `${CURRENCIES[from].symbol}${amt.toLocaleString()} ${from} = ${CURRENCIES[to].symbol}${result.toFixed(2)} ${to}`;
  document.getElementById('cur-rate-note').textContent =
    `1 ${from} = ${rate.toFixed(4)} ${to} · Rates are indicative`;
}

document.getElementById('cur-convert').addEventListener('click', convertCurrency);

document.querySelectorAll('.qc-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    fromSel.value = btn.dataset.from;
    toSel.value   = btn.dataset.to;
    convertCurrency();
  });
});
document.getElementById('cur-amount').addEventListener('keydown', e => {
  if (e.key === 'Enter') convertCurrency();
});


/* ══════════════════════════════════════════════
   BMI CALCULATOR
══════════════════════════════════════════════ */
let bmiUnit = 'metric';

window.setBmiUnit = function(unit) {
  bmiUnit = unit;
  document.getElementById('bmi-metric').classList.toggle('active', unit === 'metric');
  document.getElementById('bmi-imperial').classList.toggle('active', unit === 'imperial');
  document.getElementById('bmi-h-unit').textContent = unit === 'metric' ? '(cm)' : '(inches)';
  document.getElementById('bmi-w-unit').textContent = unit === 'metric' ? '(kg)' : '(lbs)';
  document.getElementById('bmi-height').placeholder = unit === 'metric' ? '170' : '67';
  document.getElementById('bmi-weight').placeholder = unit === 'metric' ? '65'  : '143';
  document.getElementById('bmi-result').style.display = 'none';
};

document.getElementById('bmi-calc-btn').addEventListener('click', () => {
  let h = parseFloat(document.getElementById('bmi-height').value);
  let w = parseFloat(document.getElementById('bmi-weight').value);
  if (isNaN(h) || isNaN(w) || h <= 0 || w <= 0) { alert('Enter valid height and weight'); return; }

  let bmi;
  if (bmiUnit === 'metric') {
    bmi = w / ((h / 100) ** 2);
  } else {
    bmi = (w / (h * h)) * 703;
  }
  bmi = Math.round(bmi * 10) / 10;

  let cat, color, pct, note;
  if      (bmi < 18.5) { cat='Underweight'; color='#74c7e5'; pct=15;  note='Consider consulting a nutritionist to reach a healthy weight range.'; }
  else if (bmi < 25)   { cat='Normal';      color='#5cb85c'; pct=38;  note='Great! You\'re in the healthy BMI range. Keep it up!'; }
  else if (bmi < 30)   { cat='Overweight';  color='#f9c74f'; pct=63;  note='A balanced diet and regular exercise can help reach your ideal weight.'; }
  else                 { cat='Obese';        color='#e63946'; pct=85;  note='Please consider speaking with a healthcare professional for guidance.'; }

  const box = document.getElementById('bmi-result');
  box.style.display = 'block';
  document.getElementById('bmi-score').textContent  = bmi;
  document.getElementById('bmi-cat').textContent    = cat;
  document.getElementById('bmi-cat').style.color    = color;
  document.getElementById('bmi-pointer').style.left = pct + '%';
  document.getElementById('bmi-note').textContent   = note;
});


/* ══════════════════════════════════════════════
   BIRTHDAY CALCULATOR
══════════════════════════════════════════════ */
const ZODIAC = [
  {name:'Capricorn ♑',end:[1,19]},{name:'Aquarius ♒',end:[2,18]},{name:'Pisces ♓',end:[3,20]},
  {name:'Aries ♈',end:[4,19]},{name:'Taurus ♉',end:[5,20]},{name:'Gemini ♊',end:[6,20]},
  {name:'Cancer ♋',end:[7,22]},{name:'Leo ♌',end:[8,22]},{name:'Virgo ♍',end:[9,22]},
  {name:'Libra ♎',end:[10,22]},{name:'Scorpio ♏',end:[11,21]},{name:'Sagittarius ♐',end:[12,21]},
  {name:'Capricorn ♑',end:[12,31]}
];

function getZodiac(month, day) {
  for (const z of ZODIAC) {
    if (month < z.end[0] || (month === z.end[0] && day <= z.end[1])) return z.name;
  }
  return 'Capricorn ♑';
}

const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

document.getElementById('bday-calc-btn').addEventListener('click', () => {
  const val = document.getElementById('bday-input').value;
  if (!val) { alert('Please select your birthday'); return; }

  const bday = new Date(val);
  const today = new Date();
  today.setHours(0,0,0,0);

  if (bday > today) { alert('Date of birth cannot be in the future'); return; }

  // Age
  let years  = today.getFullYear() - bday.getFullYear();
  let months = today.getMonth() - bday.getMonth();
  let days   = today.getDate()  - bday.getDate();

  if (days < 0) { months--; const prev = new Date(today.getFullYear(), today.getMonth(), 0); days += prev.getDate(); }
  if (months < 0) { years--; months += 12; }

  // Next birthday
  let nextBday = new Date(today.getFullYear(), bday.getMonth(), bday.getDate());
  if (nextBday <= today) nextBday.setFullYear(today.getFullYear() + 1);
  const daysToNext = Math.round((nextBday - today) / 86400000);

  // Total days lived
  const totalDays = Math.round((today - bday) / 86400000);

  // Weekday born
  const bornDay = WEEKDAYS[bday.getDay()];

  // Zodiac
  const zodiac = getZodiac(bday.getMonth() + 1, bday.getDate());

  const box = document.getElementById('bday-result');
  box.style.display = 'block';
  document.getElementById('bday-years').textContent  = years;
  document.getElementById('bday-months').textContent = months;
  document.getElementById('bday-days').textContent   = days;

  document.getElementById('bday-next').innerHTML =
    `🎂 Next birthday in <strong>${daysToNext === 0 ? 'Today! 🎉' : daysToNext + ' days'}</strong>`;
  document.getElementById('bday-weekday').innerHTML =
    `📅 You were born on a <strong>${bornDay}</strong>`;
  document.getElementById('bday-totaldays').innerHTML =
    `⏳ You have lived <strong>${totalDays.toLocaleString()} days</strong>`;
  document.getElementById('bday-zodiac').innerHTML =
    `✨ Your zodiac sign is <strong>${zodiac}</strong>`;
});


