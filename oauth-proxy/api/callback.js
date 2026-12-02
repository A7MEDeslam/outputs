// Step 2 of the GitHub sign-in: swap the code for a token and hand it to the
// dashboard window. The token is only ever sent to ALLOWED_ORIGIN.
module.exports = async (req, res) => {
  const origin = process.env.ALLOWED_ORIGIN;
  const url = new URL(req.url, `https://${req.headers.host}`);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const savedState = (req.headers.cookie || '')
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith('oauth_state='))
    ?.split('=')[1];

  const finish = message => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Set-Cookie', 'oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0');
    res.end(`<!doctype html><meta charset="utf-8"><title>Signing in…</title>
<p>You can close this window. · تقدر تقفل النافذة دي.</p>
<script>
  (function () {
    var message = ${JSON.stringify(message).replace(/</g, '\\u003c')};
    if (window.opener) window.opener.postMessage(message, ${JSON.stringify(origin)});
    window.close();
  })();
</script>`);
  };

  if (!origin) return finish('authorization:github:error:' + JSON.stringify({ message: 'ALLOWED_ORIGIN is not set' }));
  if (!code || !state || !savedState || state !== savedState) {
    return finish('authorization:github:error:' + JSON.stringify({ message: 'invalid state' }));
  }

  const response = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.OAUTH_CLIENT_ID,
      client_secret: process.env.OAUTH_CLIENT_SECRET,
      code,
    }),
  });
  const data = await response.json();
  if (!data.access_token) {
    return finish('authorization:github:error:' + JSON.stringify({ message: data.error || 'no token' }));
  }
  finish('authorization:github:success:' + JSON.stringify({ token: data.access_token, provider: 'github' }));
};
