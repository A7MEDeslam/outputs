# Kimiton dashboard sign-in (GitHub OAuth proxy)

Two small Vercel functions that let the dashboard sign in with GitHub.
They store nothing. The token goes only to `ALLOWED_ORIGIN`.

## Setup

1. Push this repo to GitHub and turn on Pages:
   https://github.com/A7MEDeslam/outputs/settings/pages (Deploy from branch `main`, folder `/ (root)`).
2. Create a Vercel project from this repo: https://vercel.com/new
   Set **Root Directory** to `oauth-proxy`. Note the project URL, e.g. `https://kimiton-oauth.vercel.app`.
3. Create the GitHub OAuth app: https://github.com/settings/applications/new
   - Homepage URL: `https://a7medeslam.github.io/outputs/Catalog-Kimiton/`
   - Authorization callback URL: `https://<your-vercel-project>.vercel.app/api/callback`
   Copy the Client ID and generate a Client secret.
4. In Vercel, project Settings → Environment Variables, add:
   - `OAUTH_CLIENT_ID`: the Client ID
   - `OAUTH_CLIENT_SECRET`: the Client secret (never share it in chat)
   - `ALLOWED_ORIGIN`: `https://a7medeslam.github.io`
   Then redeploy.
5. Put the Vercel project URL in `GH.oauth` at the top of the script in `Catalog-Kimiton/admin/index.html`.
6. Add people who may edit: https://github.com/A7MEDeslam/outputs/settings/access (they need write access).

Only people with write access to the repo can save, because the dashboard commits as them.
