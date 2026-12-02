const crypto = require('crypto');

// CORS for the dashboard origin only, and the phone + password check.
function cors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return false; }
  if (req.method !== 'POST') { res.statusCode = 405; res.end(); return false; }
  return true;
}

const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a ?? '')).digest();
  const y = crypto.createHash('sha256').update(String(b ?? '')).digest();
  return crypto.timingSafeEqual(x, y);
};

function authorized(body) {
  const okPhone = same(body.phone, process.env.ADMIN_PHONE);
  const okPass = same(body.password, process.env.ADMIN_PASSWORD);
  return Boolean(process.env.ADMIN_PHONE && process.env.ADMIN_PASSWORD) && okPhone && okPass;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (_) { return {}; }
}

const send = (res, status, data) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
};

module.exports = { cors, authorized, readBody, send };
