const exprEl = document.getElementById('expr');
const mainEl = document.getElementById('main');

const SYMBOL = { '+': '+', '-': '−', '*': '×', '/': '÷' };
const MAX_DIGITS = 12;

// State: tokens holds the finished part, e.g. [5, '+', 3, '*'] while the user types the next number.
let tokens, current, awaiting, justEvaluated, lastExpr, errorMsg;

function reset() {
  tokens = []; current = '0'; awaiting = false; justEvaluated = false; lastExpr = ''; errorMsg = '';
  render();
}

function formatNumber(str) {
  if (str.includes('e')) return str;
  const [int, dec] = str.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return dec === undefined ? grouped : `${grouped}.${dec}`;
}

function tokensToText(list) {
  return list.map(t => (typeof t === 'number' ? formatNumber(String(t)) : SYMBOL[t])).join(' ');
}

function render() {
  exprEl.textContent = justEvaluated ? lastExpr : tokensToText(tokens);
  if (errorMsg) {
    mainEl.textContent = errorMsg;
  } else {
    mainEl.textContent = formatNumber(current);
  }
  mainEl.classList.toggle('error', Boolean(errorMsg));
  mainEl.classList.toggle('small', !errorMsg && mainEl.textContent.length > 11);
}

function startFresh() { if (errorMsg || justEvaluated) reset(); }

function inputDigit(d) {
  startFresh();
  if (awaiting) { current = '0'; awaiting = false; }
  if (current === '0') current = d;
  else if (current.replace(/[-.]/g, '').length < MAX_DIGITS) current += d;
  render();
}

function inputDecimal() {
  startFresh();
  if (awaiting) { current = '0'; awaiting = false; }
  if (!current.includes('.')) current += '.';
  render();
}

function inputOperator(op) {
  if (errorMsg) return;
  if (awaiting) {
    tokens[tokens.length - 1] = op;               // change the operator you just pressed
  } else {
    tokens.push(parseFloat(current), op);         // operator chaining: keep building the expression
    awaiting = true;
  }
  justEvaluated = false;
  render();
}

// Own evaluation logic (no eval): multiply and divide first, then add and subtract.
function evaluate(list) {
  const out = [list[0]];
  for (let i = 1; i < list.length; i += 2) {
    const op = list[i], n = list[i + 1];
    if (op === '*') out[out.length - 1] *= n;
    else if (op === '/') {
      if (n === 0) return null;                   // division by zero
      out[out.length - 1] /= n;
    } else out.push(op, n);
  }
  let result = out[0];
  for (let i = 1; i < out.length; i += 2) {
    result = out[i] === '+' ? result + out[i + 1] : result - out[i + 1];
  }
  return result;
}

function equals() {
  if (errorMsg) return;
  const full = awaiting ? tokens.slice(0, -1) : [...tokens, parseFloat(current)];
  if (full.length === 0) return;
  const result = evaluate(full);
  if (result === null) { errorMsg = 'Cannot divide by zero'; render(); return; }
  if (!Number.isFinite(result)) { errorMsg = 'Number too large'; render(); return; }
  lastExpr = tokensToText(full) + ' =';
  current = String(parseFloat(result.toPrecision(12)));   // trims 0.1 + 0.2 style float noise
  tokens = []; awaiting = false; justEvaluated = true;
  render();
}

function backspace() {
  if (errorMsg || justEvaluated) { reset(); return; }
  if (awaiting) {                                 // step back into the previous number
    tokens.pop();
    current = String(tokens.pop());
    awaiting = false;
  } else {
    current = current.slice(0, -1);
    if (current === '' || current === '-') current = '0';
  }
  render();
}

function handleButton(btn) {
  if (btn.dataset.digit !== undefined) inputDigit(btn.dataset.digit);
  else if (btn.dataset.op) inputOperator(btn.dataset.op);
  else if (btn.dataset.action === 'decimal') inputDecimal();
  else if (btn.dataset.action === 'equals') equals();
  else if (btn.dataset.action === 'clear') reset();
  else if (btn.dataset.action === 'backspace') backspace();
}

document.querySelectorAll('.key').forEach(btn => {
  btn.addEventListener('click', () => handleButton(btn));
});

// Keyboard support
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (/^[0-9]$/.test(k)) inputDigit(k);
  else if (k === '.' || k === ',') inputDecimal();
  else if (['+', '-', '*', '/'].includes(k)) { e.preventDefault(); inputOperator(k); }
  else if (k === 'Enter' || k === '=') { e.preventDefault(); equals(); }
  else if (k === 'Backspace') backspace();
  else if (k === 'Escape' || k === 'c' || k === 'C') reset();
});

reset();