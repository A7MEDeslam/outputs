// Commits the catalog files to GitHub as one commit, using GITHUB_TOKEN kept on Vercel.
const { cors, authorized, readBody, send } = require('./_common');

const REPO = process.env.GITHUB_REPO || 'A7MEDeslam/outputs';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const BASE = 'Catalog-Kimiton';
const allowedPath = p => /^data\/(categories|products)\.json$/.test(p) || /^assets\/[a-z0-9][a-z0-9._-]{0,80}\.(png|jpe?g|webp|gif|svg)$/.test(p);

async function gh(path, options = {}) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'User-Agent': 'kimiton-dashboard',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return res.json();
}

module.exports = async (req, res) => {
  if (!cors(req, res)) return;
  const body = await readBody(req);
  if (!authorized(body)) return send(res, 401, { error: 'wrong phone or password' });
  const files = Array.isArray(body.files) ? body.files : [];
  if (!files.length || files.some(f => !f || !allowedPath(f.path) || typeof f.base64 !== 'string')) {
    return send(res, 400, { error: 'invalid files' });
  }
  try {
    const ref = await gh(`git/ref/heads/${BRANCH}`);
    const head = await gh(`git/commits/${ref.object.sha}`);
    const entries = [];
    for (const f of files) {
      const blob = await gh('git/blobs', { method: 'POST', body: JSON.stringify({ content: f.base64, encoding: 'base64' }) });
      entries.push({ path: `${BASE}/${f.path}`, mode: '100644', type: 'blob', sha: blob.sha });
    }
    const tree = await gh('git/trees', { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree: entries }) });
    const commit = await gh('git/commits', { method: 'POST', body: JSON.stringify({ message: 'Update catalog from dashboard', tree: tree.sha, parents: [ref.object.sha] }) });
    await gh(`git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
    send(res, 200, { ok: true });
  } catch (err) {
    send(res, 500, { error: err.message });
  }
};
