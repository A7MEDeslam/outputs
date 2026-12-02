// Checks the phone + password. Nothing is stored.
const { cors, authorized, readBody, send } = require('./_common');

module.exports = async (req, res) => {
  if (!cors(req, res)) return;
  const body = await readBody(req);
  if (!authorized(body)) return send(res, 401, { error: 'wrong phone or password' });
  send(res, 200, { ok: true });
};
