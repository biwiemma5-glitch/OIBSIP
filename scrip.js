const form = document.getElementById('form');
const input = document.getElementById('value');
const errorBox = document.getElementById('error');
const fill = document.getElementById('fill');
const gauge = document.getElementById('gauge');

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;     // plain decimal numbers only
const ABS_ZERO_C = -273.15;
const LIMIT_TEXT = { C: '−273.15 °C', F: '−459.67 °F', K: '0 K' };

const getUnit = () => document.querySelector('input[name="unit"]:checked').value;

function toCelsius(v, unit) {
  if (unit === 'C') return v;
  if (unit === 'F') return (v - 32) * 5 / 9;
  return v - 273.15;                            // Kelvin
}
const fromCelsius = c => ({ C: c, F: c * 9 / 5 + 32, K: c + 273.15 });

function format(n) {
  const r = Math.round(n * 100) / 100;
  return (Object.is(r, -0) ? 0 : r).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

// Returns { ok, message } or { ok, celsius }
function validate() {
  const raw = input.value.trim();
  if (raw === '') return { ok: false, message: 'Enter a temperature to convert.' };
  if (!NUMBER.test(raw)) return { ok: false, message: 'Use numbers only, for example 36.6 or -40.' };
  const unit = getUnit();
  const celsius = toCelsius(parseFloat(raw), unit);
  if (celsius < ABS_ZERO_C - 1e-9) {
    return { ok: false, message: `That is below absolute zero (${LIMIT_TEXT[unit]}). Nothing can be colder.` };
  }
  return { ok: true, celsius, unit };
}

function showError(message) {
  errorBox.textContent = message || '';
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

function updateGauge(celsius) {
  const pct = Math.min(Math.max((celsius + 50) / 170, 0), 1);   // -50 °C to 120 °C
  const hue = 205 - pct * 197;                                  // blue to red
  gauge.style.setProperty('--heat', `hsl(${hue}, 70%, 48%)`);
  fill.style.height = `${pct * 100}%`;
}

function clearResults() {
  ['C', 'F', 'K'].forEach(u => {
    document.getElementById('out-' + u).textContent = '–';
    document.querySelector(`.row[data-unit="${u}"]`).classList.remove('is-input');
  });
  gauge.style.removeProperty('--heat');
  fill.style.height = '0';
}

function convert() {
  const result = validate();
  if (!result.ok) { showError(result.message); clearResults(); return; }
  showError('');
  const all = fromCelsius(result.celsius);
  document.getElementById('out-C').textContent = `${format(all.C)} °C`;
  document.getElementById('out-F').textContent = `${format(all.F)} °F`;
  document.getElementById('out-K').textContent = `${format(all.K)} K`;
  document.querySelectorAll('.row').forEach(r => r.classList.toggle('is-input', r.dataset.unit === result.unit));
  updateGauge(result.celsius);
}

// Real-time validation while typing or changing the unit (no result until Convert)
function liveCheck() {
  if (input.value.trim() === '') { showError(''); return; }
  const result = validate();
  showError(result.ok ? '' : result.message);
}

form.addEventListener('submit', e => { e.preventDefault(); convert(); });
input.addEventListener('input', liveCheck);
document.querySelectorAll('input[name="unit"]').forEach(r => r.addEventListener('change', liveCheck));