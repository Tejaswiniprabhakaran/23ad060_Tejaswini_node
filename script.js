// script.js
async function fetchRates() {
  const res = await fetch('/api/rates');
  return res.json();
}

async function populateSelects() {
  const rates = await fetchRates();
  const keys = Object.keys(rates).sort();
  const fromSel = document.getElementById('from');
  const toSel = document.getElementById('to');
  fromSel.innerHTML = '';
  toSel.innerHTML = '';
  keys.forEach(k => {
    const opt1 = document.createElement('option'); opt1.value = k; opt1.textContent = k;
    const opt2 = document.createElement('option'); opt2.value = k; opt2.textContent = k;
    fromSel.appendChild(opt1);
    toSel.appendChild(opt2);
  });
  // set defaults
  fromSel.value = 'USD' in rates ? 'USD' : keys[0];
  toSel.value = 'INR' in rates ? 'INR' : keys[keys.length-1];
}

async function doConvert() {
  const amount = document.getElementById('amount').value;
  const from = document.getElementById('from').value;
  const to = document.getElementById('to').value;
  if (!amount || isNaN(amount)) {
    alert('Enter a valid amount');
    return;
  }
  const q = new URLSearchParams({ amount, from, to });
  const res = await fetch('/api/convert?' + q.toString());
  const data = await res.json();
  const out = document.getElementById('output');
  if (data.error) {
    out.textContent = 'Error: ' + data.error;
    return;
  }
  out.innerHTML = `<strong>${data.amount} ${data.from}</strong> = <strong>${data.result} ${data.to}</strong>
    <div class="small">Rates: 1 ${data.from} = ${(data.rateTo / data.rateFrom).toFixed(6)} ${data.to}</div>`;
}

// swap button
document.getElementById('swapBtn').addEventListener('click', () => {
  const from = document.getElementById('from');
  const to = document.getElementById('to');
  const tmp = from.value;
  from.value = to.value;
  to.value = tmp;
});

// convert button
document.getElementById('convertBtn').addEventListener('click', doConvert);
document.getElementById('amount').addEventListener('keydown', (e) => { if (e.key === 'Enter') doConvert(); });

// Manage rates: show list, save, delete
async function showRatesList() {
  const rates = await fetchRates();
  const container = document.getElementById('ratesList');
  container.innerHTML = '';
  const keys = Object.keys(rates).sort();
  keys.forEach(k => {
    const row = document.createElement('div'); row.className = 'rate-row';
    row.innerHTML = `<div class="left">${k} : <span class="muted">${rates[k]}</span></div>
      <div class="right">
        <button onclick="fillEdit('${k}', ${rates[k]})">Edit</button>
        ${k === 'USD' ? '' : `<button class="del" onclick="deleteRate('${k}')">Delete</button>`}
      </div>`;
    container.appendChild(row);
  });
}

// fill edit fields
function fillEdit(code, rate) {
  document.getElementById('curCode').value = code;
  document.getElementById('curRate').value = rate;
}

// save rate
document.getElementById('saveRateBtn').addEventListener('click', async () => {
  const code = (document.getElementById('curCode').value || '').trim().toUpperCase();
  const rate = document.getElementById('curRate').value;
  if (!code || !rate) return alert('Enter currency code and rate');
  const res = await fetch('/api/rates', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ currency: code, rate: Number(rate) })
  });
  const data = await res.json();
  if (data.error) return alert('Error: ' + data.error);
  await populateSelects();
  await showRatesList();
  document.getElementById('curCode').value = '';
  document.getElementById('curRate').value = '';
});

// delete rate
async function deleteRate(code) {
  if (!confirm(`Delete ${code}?`)) return;
  const res = await fetch('/api/rates/' + encodeURIComponent(code), { method: 'DELETE' });
  const data = await res.json();
  if (data.error) return alert('Error: ' + data.error);
  await populateSelects();
  await showRatesList();
}

// initial load
(async function init() {
  await populateSelects();
  await showRatesList();
})();
