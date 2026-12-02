# Kimiton dashboard backend (Vercel)

Two small functions. The dashboard signs in with a phone number and password,
and saves by committing to GitHub through this backend.

- `api/login.js` checks the phone and password.
- `api/save.js` checks them again, then commits the catalog files with `GITHUB_TOKEN`.

## Vercel environment variables (Settings → Environment Variables, then Redeploy)

| Name | Value |
| --- | --- |
| `ADMIN_PHONE` | the dashboard phone number |
| `ADMIN_PASSWORD` | the dashboard password (change it here any time) |
| `GITHUB_TOKEN` | fine-grained token for `A7MEDeslam/outputs`, Contents: read and write |
| `ALLOWED_ORIGIN` | `https://a7medeslam.github.io` |

The dashboard address is `GH.oauth` at the top of the script in `Catalog-Kimiton/admin/index.html`.
