# BioVerse web (B2B portal and admin console)

React 19 + Vite + TypeScript. One app, two areas:

- `/` – the B2B ESG portal for company sponsors.
- `/admin` – the back-office admin console for the BioVerse team (separate login, own layout).

## Run it

```bash
npm install
# Point at the API. Use the local API while developing, never production credentials on a dev machine.
VITE_API_BASE_URL=http://localhost:8090/v1 npm run dev     # http://localhost:5173 and http://localhost:5173/admin
npm test            # vitest
npm run build       # type-check + production build into dist/
```

`VITE_API_BASE_URL` defaults to `https://api.ourprojects.my.id/v1` when unset.

When you host the build, send every path under `/admin` to `index.html` (single-page app fallback), for example
`try_files $uri /index.html;` in nginx. The API must list the site's origin in `ALLOWED_ORIGINS`, and the storage bucket
must allow `PUT` from that origin (CORS) for image uploads.

## Admin console

### What it does

| Page | Who sees it | What it's for |
| --- | --- | --- |
| Projects | super admin, operations (edit); finance, support (read only) | Create and edit donation projects |
| Zones | super admin, operations | Restoration sites; a zone's name is the location donors see |
| Field evidence | super admin, operations | Month 1, 3 and 6 growth photos for adopted units |
| Mission reviews | super admin, operations | Approve or reject mission photos sent by users |
| News | super admin, content | Articles in the app's news feed |

Menu items a role can't use are hidden, and opening their address shows "Your role can't open this page". The API
enforces the same rules; a 403 from the API shows "Your role can't do this."

The admin session (access and refresh token) is kept in `sessionStorage`, so it ends when the tab closes. It is never
written to `localStorage`. When the access token expires the console refreshes it once; if that fails you go back to the
login page with "Your session expired".

### 1. Create the first admin

Admins can't sign up through the API. Create the first one on the server (or your machine) with `adminctl` from the
backend repo, using the same `DATABASE_URL` as the API you want to sign in to:

```bash
cd bioverse-backend
DATABASE_URL='postgres://user:pass@host:5432/bioverse?sslmode=disable' \
  go run ./cmd/adminctl create --email you@bioverse.id --name "Your Name" --role super_admin
# It asks for the password (12+ characters) without echoing it.
```

Roles: `super_admin`, `operations`, `finance`, `content`, `support`. Other useful commands:

```bash
go run ./cmd/adminctl unlock --email you@bioverse.id      # after 5 failed sign-ins the account locks for 15 minutes
go run ./cmd/adminctl reset-mfa --email you@bioverse.id   # lost phone: set MFA up again at next sign-in
```

### 2. Sign in and set up two-step sign-in

1. Open `/admin` and sign in with your email and password.
2. The first time, the console shows a QR code and a setup key. Scan it with an authenticator app (Google
   Authenticator, Microsoft Authenticator, 1Password…) or type the key in by hand.
3. Enter the 6-digit code the app shows. Two-step sign-in is now on.
4. From then on, every sign-in asks for a fresh 6-digit code after the password.

If the code is refused, make sure your phone's clock is set automatically and use the newest code. If the account is
locked, wait 15 minutes or ask a super admin to run `adminctl unlock`.

### 3. Add a donation project

1. **Zones → New zone** (skip if the site already exists): name (what donors see as the location), region, province,
   ecosystem, who it's for, and coordinates.
   For coral, adoptions are placed on spider frames in the zone; the project form warns you if the zone has no free
   frame slots, because coral donations fail without them.
2. **Projects → New project**:
   - Basics: title, ecosystem (coral, mangrove, tree), species or planting type, description, goals.
   - Location and image: pick the zone and upload a cover image (JPG, PNG or WebP up to 10 MB). The file goes straight
     to storage with a presigned URL; the returned public URL is saved as the project image.
   - Units and price: unit name (fragment, seedling, tree), currency (IDR or USD), price per unit, optional price in
     points, target units. The target amount is price × units unless you untick the box.
   - Schedule and status: donation dates (optional) and status. Choose **Open for donation** to publish it in the app,
     or **Draft** to keep it hidden.
3. Save. The project appears in the list; filter by status or ecosystem to find it.

The side panel on the form explains what donors see and shows a card preview. The **Urgent** badge is automatic: the
app shows it when donations close within 30 days or the project is 80% funded.

After creation you can change the title, description, goals, status, site health, price and cover image. Zone,
ecosystem, units, targets and dates are fixed once created. Draft projects stay hidden from the app, even for someone
who has the link.

### 4. Publish milestone (growth) photos

1. **Field evidence** → choose the project.
2. Pick the adopted unit from the list (owner, quantity and which months already have a report are shown). Coral units
   are fragments; mangrove and tree units are donations. You can also paste a unit ID by hand.
3. Choose month 1, 3 or 6. The title is pre-filled with the standard text for that month (edit if you like).
4. Add notes (up to 150 characters; start with the growth in cm, the app reads the first number as growth), upload the
   field photo, set when it was taken, and optionally GPS and depth.
5. **Save growth report**. Donors who adopted that unit see it on the unit's timeline in the app.

### 5. Review missions

**Mission reviews** lists photos users sent as mission proof, starting with the ones that need a person to check. Click
a photo to see it full size. **Approve** gives the user the mission's points and XP. **Reject** asks for a reason, which
the user sees. Other tabs show pending, approved and rejected submissions.

### Code map

- `src/admin/AdminApp.tsx` – layout, routing guard, session handling
- `src/admin/roles.ts` – role → menu mapping
- `src/admin/api/` – API client, problem+json parsing, presigned upload
- `src/admin/validation.ts` – form checks that mirror the backend and database limits
- `src/admin/pages/` – login, projects, zones, news, mission reviews, field evidence
- `src/admin/__tests__/` – vitest tests
