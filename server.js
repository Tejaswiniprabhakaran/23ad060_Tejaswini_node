// server.js
const express = require('express');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const RATES_FILE = path.join(__dirname, 'rates.json');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Utility: load & save rates
function loadRates() {
  try {
    const raw = fs.readFileSync(RATES_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return { USD: 1 };
  }
}
function saveRates(rates) {
  fs.writeFileSync(RATES_FILE, JSON.stringify(rates, null, 2), 'utf8');
}

// Convert logic: rates are relative to USD
// amount_in_to = amount * (rate_to / rate_from)
function convert(amount, from, to, rates) {
  if (!rates[from] || !rates[to]) return null;
  const amt = Number(amount);
  if (Number.isNaN(amt)) return null;
  const usd = amt / rates[from];           // amount in USD
  const converted = usd * rates[to];
  return converted;
}

// GET /api/rates  -> returns rates object
app.get('/api/rates', (req, res) => {
  const rates = loadRates();
  res.json(rates);
});

// GET /api/convert?from=INR&to=USD&amount=100
app.get('/api/convert', (req, res) => {
  const from = (req.query.from || '').toUpperCase();
  const to = (req.query.to || '').toUpperCase();
  const amount = req.query.amount;
  if (!from || !to || amount === undefined) {
    return res.status(400).json({ error: 'from, to and amount are required' });
  }
  const rates = loadRates();
  const result = convert(amount, from, to, rates);
  if (result === null) return res.status(400).json({ error: 'invalid currency or amount' });
  // return rounded value (2 decimal places)
  const rounded = Math.round((result + Number.EPSILON) * 100) / 100;
  res.json({ from, to, amount: Number(amount), result: rounded, rateFrom: rates[from], rateTo: rates[to] });
});

// POST /api/rates  -> body: { currency: "INR", rate: 83.25 }  (create/update)
app.post('/api/rates', (req, res) => {
  const { currency, rate } = req.body;
  if (!currency || rate === undefined) return res.status(400).json({ error: 'currency and rate required' });
  const cur = String(currency).toUpperCase();
  const r = Number(rate);
  if (Number.isNaN(r) || r <= 0) return res.status(400).json({ error: 'rate must be a positive number' });
  const rates = loadRates();
  rates[cur] = r;
  saveRates(rates);
  res.json({ ok: true, rates });
});

// DELETE /api/rates/:currency  -> remove a currency (except USD)
app.delete('/api/rates/:currency', (req, res) => {
  const cur = String(req.params.currency || '').toUpperCase();
  if (!cur) return res.status(400).json({ error: 'currency required' });
  if (cur === 'USD') return res.status(400).json({ error: 'cannot delete base USD' });
  const rates = loadRates();
  if (!rates[cur]) return res.status(404).json({ error: 'currency not found' });
  delete rates[cur];
  saveRates(rates);
  res.json({ ok: true, rates });
});

// Start
app.listen(PORT, () => console.log(`Currency converter running at http://localhost:${PORT}`));
