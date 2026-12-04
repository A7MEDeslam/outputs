// Public, read-only copy of the catalog data. It reads GitHub with the server token
// (5000 requests an hour) so visitors never hit GitHub's low anonymous limit.
const REPO = process.env.GITHUB_REPO || 'A7MEDeslam/outputs';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const BASE = 'Catalog-Kimiton';

async function file(name) {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${BASE}/data/${name}?ref=${BRANCH}`, {
    headers: {
      Accept: 'application/vnd.github.raw+json',
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      'User-Agent': 'kimiton-dashboard',
    },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return res.json();
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  try {
    const [categories, products] = await Promise.all([file('categories.json'), file('products.json')]);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'public, s-maxage=3, stale-while-revalidate=30');
    res.end(JSON.stringify({ categories, products }));
  } catch (err) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err.message }));
  }
};
