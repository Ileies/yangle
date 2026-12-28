# Yangle

Mobile-first, swipe-based photo triage app. Upload an album, swipe through the photos like
vocabulary flashcards (discard / favorite / keep), optionally share the album with someone else
to decide solo or jointly, then download the photos you kept as a ZIP.

Named after Yang (my girlfriend) + "angle"/"untangle" — also a nod to the yin-yang duality the
core swipe decision (keep vs. delete) mirrors, which shows up in a couple of deliberate visual
touches (see [Design language](#design-language)).

No i18n (English only), no hosted database, no S3 — this is a small, self-hosted, single-file
SQLite app that keeps uploaded photos on local disk.

## Features

- **Info page** on `/` for everyone who is not signed in: what Yangle does, a sample album to swipe
  through without an account, and plain answers about what happens to the photos. See
  [Info page](#info-page).
- **Passwordless auth** - magic-link email sign-in with a 6-digit code alternative (for signing in
  on a different device than the one the email is read on), revocable sessions. Optionally
  **Login with RizinOS**, see [Login with RizinOS](#login-with-rizinos).
- **Profile pictures**: optional, cut to size right after choosing, visible only to people who share
  an album with you. See [Profile pictures](#profile-pictures).
- **Albums**: create, upload (drag/pick files or a whole folder), share. HEIC/HEIF and AVIF
  decoding requires a supported macOS/Windows host; Linux uploads must use JPEG, PNG or WebP.
- **Dedup on upload** — content-hash based, so re-uploading the same photo (even renamed) never
  creates a duplicate; a name conflict on the same content prompts you to pick which name to
  keep.
- **Burst/near-duplicate resolution** — photos from one upload are gated by capture metadata,
  then verified with dHash, structural similarity, and color similarity. Confirmed bursts are
  resolved via a single-elimination bracket before they reach the swipe deck.
- **The swipe deck**: full-screen, gesture-driven sorting with pinch-zoom, prefetching, undo and
  saving that survives a lost connection. See [How it works](#how-it-works) for the design.
- **The album page**: all photos with your decisions on them, filters, changing one or many
  decisions at any time, a full-screen viewer, and always one suggested next step.
- **Sharing** — invite by email or shareable link, `contributor` (can upload) vs. `viewer`
  (can only decide) roles, independent or joint (`together`) decision modes. In `together` mode,
  everyone swipes independently and a resolve screen surfaces only the photos where decisions
  disagree, for one final joint call.
- **Downloads**: a resumable ZIP of everything you kept/favorited, which also says what is new since
  your last download and how many photos are not sorted yet.

## Tech stack

- **SvelteKit 3** + **Svelte 5** (runes) on **Bun**
- **Tailwind CSS 4** + **DaisyUI 5** with two themes of its own (`app.css`), and the self-hosted fonts
  **Special Gothic** and **Special Gothic Expanded One**
- **Drizzle ORM** over **SQLite** (`bun:sqlite` at runtime — no native `better-sqlite3` build
  needed; see [NixOS notes](#nixos-notes))
- **`@sveltejs/adapter-bun`** — self-hosted on Bun, matching the "storage is local disk" design
- **`Bun.Image`** for thumbnails, previews and JPEG compatibility renditions on supported hosts;
  **`pngjs`** reads the small generated PNGs used for duplicate fingerprints (pure JavaScript).
  **`fflate`** handles streamed ZIP downloads.
- **`openid-client`** for the OpenID Connect side of Login with RizinOS
- `bun test` for unit tests of pure logic; no route, database or gesture tests yet, see `TODO.md`
- Installable PWA (`static/manifest.webmanifest` + icons). No offline support: the app is
  inherently server-backed, only the installability layer is provided.

## Getting started

### Prerequisites

- [Bun >= 1.4.0](https://bun.com/docs/installation), including in production (`bun run start`).
- A SQLite-capable environment; see [NixOS notes](#nixos-notes) below.

### Setup

```sh
bun install
cp .env.example .env   # then fill in SMTP_* if you want real emails; see below
bun run db:migrate
bun run dev
```

Open the printed URL (default `http://localhost:5173`). Sign in with any email — with no SMTP
configured, the magic link is logged to the console instead of actually emailed, which is the
easiest way to develop locally.

### Environment variables (`.env`)

| Variable                                                            | Purpose                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATA_DIR`                                                          | Root for all persistent data: `local.db`, originals, previews, thumbnails and ZIPs. Defaults to `storage/`. Relative to the working directory, or an absolute path such as `/var/lib/yangle`.                                                                       |
| `ORIGIN`                                                            | Public app origin used to build absolute links in emails; defaults to `http://localhost:5173` in development                                                                                                                                                        |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | SMTP creds for sending real magic-link emails. Leave blank in dev — see above. `SMTP_FROM`'s domain must have SPF/DKIM authorization on that SMTP account, or receiving providers will silently spam-filter or drop the mail even though your server "accepted" it. |

`RIZINOS_CLIENT_ID` and `RIZINOS_CLIENT_SECRET` switch on [Login with RizinOS](#login-with-rizinos);
without both, the app never mentions it. `RIZINOS_ISSUER` defaults to production,
`https://api.rizinos.com`.

`LEGAL_NAME` and `LEGAL_EMAIL` name the person responsible for the site on `/imprint` and
`/privacy`. The running server reads them, so production needs them too; without both, the two
pages answer with a 500.

The app, Drizzle CLI and deployment database backups all use the same `DATA_DIR`.
The directory is created automatically. To separate data from code, set this in `.env`:

```dotenv
DATA_DIR=/var/lib/yangle
```

When upgrading an existing installation, stop the app, move the old root-level `local.db`
into the storage directory (including any `local.db-wal`, `local.db-shm` or `local.db-journal`
sidecars), and remove `DATABASE_URL` from the environment. It is no longer used. To change
`DATA_DIR` later, move the entire data directory to the new location before restarting;
stored photo paths are relative to it. Run `bun run db:migrate` after configuring the path.

### Scripts

| Command               | What it does                                                                  |
| --------------------- | ----------------------------------------------------------------------------- |
| `bun run dev`         | Dev server (must be `bun --bun vite dev`, wired in already — see NixOS notes) |
| `bun run build`       | Production build                                                              |
| `bun run deploy`      | Build here, rsync artifacts, migrate and restart the systemd service          |
| `bun run preview`     | Preview a production build                                                    |
| `bun run check`       | `svelte-kit sync` + `svelte-check`                                            |
| `bun run lint`        | `prettier --check` + `eslint`                                                 |
| `bun run format`      | `prettier --write`                                                            |
| `bun run db:generate` | Generate a Drizzle migration from schema changes                              |
| `bun run db:migrate`  | Apply pending migrations                                                      |
| `bun run db:studio`   | Drizzle Studio (browse/edit the SQLite DB)                                    |

The source checkout on the server lives at `/projects/private/yangle`. Production runs from
`/var/www/yangle/index.js`; the contents of `build/` are synced directly into that directory.
The adapter build leaves production dependencies external, so deployment also syncs `package.json`
and `bun.lock` and runs `bun install --production --frozen-lockfile` on the target. The target
needs Bun and rsync, but no Git checkout or PM2. Install source dependencies with
`bun install --frozen-lockfile` before building.

`bun run deploy` builds on the machine where it is invoked. On `pronix` it deploys directly;
elsewhere it uses SSH host `home`. Use `bun run deploy --local` to force direct deployment,
`bun run deploy --host user@server` for another SSH destination, or add `--dry-run` to build
and preview the file sync without stopping or modifying the deployed service.

The target must have Bun 1.4 or newer and `yangle.service` configured to run `bun ./index.js` with
working directory `/var/www/yangle`. Activate the updated NixOS configuration before the first deployment.
Run as root or grant passwordless sudo for `systemctl stop yangle.service` and
`systemctl restart yangle.service`. SSH deployments also need write access to the target.

Production environment variables can be configured in `.env` in the runtime directory or in
the target NixOS systemd service; service variables take precedence. Deployment updates generated
runtime files, dependency manifests, and production dependencies, preserving uploads, databases,
and backups.
Deployment transfers a separate temporary database copy for local migration. Relative `DATA_DIR` paths resolve inside
`/var/www/yangle`; use an absolute path to keep all data outside the deployment directory.
The script builds before stopping the service, creates a consistent SQLite snapshot on the
server, downloads it into a private temporary directory, and applies the checkout's Drizzle
migrations locally. After integrity and foreign key checks, it uploads the migrated database,
syncs the build, validates the uploaded database, and atomically replaces the production DB
while preserving its ownership and permissions. It then restarts systemd and checks HTTP on
port 3007. The service stays stopped throughout the database round trip to prevent lost writes.
Production does not receive migration scripts or the `drizzle/` directory.

Database paths use the target service's `DATA_DIR`, falling back to the runtime `.env` and
then `storage/`. The original snapshot remains at
`DATA_DIR/.deploy-<deployment-id>/original.db`; deployment prints its absolute path after
installation. Local temporary copies are removed on success or failure. A failed download,
migration or upload leaves the production database untouched and attempts to restart the
service. If deployment fails during build sync or after database installation, inspect the
service before retrying; code and database replacement are separate operations. Retained
snapshots require manual cleanup when no longer needed. Restore a snapshot only with the
service stopped and SQLite WAL state handled safely.

## NixOS notes

Image processing uses Bun's built-in codecs, without a native npm image addon or a custom
`LD_LIBRARY_PATH`. The flake provides Bun; update its nixpkgs input once Bun >= 1.4.0 is
available there. No system or flake-input update is performed as part of the migration.

[`Bun.Image`](https://bun.com/docs/runtime/image) supports JPEG, PNG and WebP on Linux.
HEIC/HEIF and AVIF decoding requires supported OS codecs on macOS/Windows. JPEG EXIF orientation
is applied automatically; PNG/WebP EXIF orientation is not. Output preserves ICC profiles.
Duplicate fingerprints use the decoded colour values, without the former explicit sRGB conversion.

- **`better-sqlite3`** (the natural `drizzle-kit` CLI driver): needs to compile from source via
  node-gyp, not set up out of the box here. Swapped for `@libsql/client` (ships prebuilt napi
  bindings), used **only** by the `drizzle-kit` CLI, never at runtime.

Also: `vite dev`/`vite build` must run as `bun --bun vite dev` (already wired into
`package.json`), not plain `vite dev` — otherwise Vite's SSR module loader falls back to
Node's ESM loader, which doesn't understand the `bun:sqlite` import scheme used by
`drizzle-orm/bun-sqlite`. Production also runs on Bun via `bun run start`.

## How it works

### Auth

- `magic_links` + `sessions` tables, helpers in `server/auth.ts`; `hooks.server.ts` fills
  `event.locals.user` from the `session` cookie (httpOnly, `sameSite: lax`, `secure` outside dev).
- `/login` takes an email, creates a link and sends it via `mail.ts` (logged to the console when
  SMTP is unconfigured). A bad, missing or reused token redirects to `/login?error=...`.
- Each link row also holds a 6-digit `code`, emailed next to the link, for signing in on another
  device. Only the newest live link per email is eligible and link and code are consumed
  together. `code_attempts` is incremented atomically _before_ comparing and the code dies after
  5 wrong guesses.
- Requests per email are rate-limited (1 minute cooldown, answered with a 429).
- `redirectTo` (same-origin paths only) round-trips through a `magic_links` column, so e.g.
  `/invite/[token]` can send a visitor through sign-in and back.
- Page loads use `requireUser(event)`, which sends visitors to `/login` and back to the page they
  wanted. `/login` submits the code by itself once it is complete.
- `POST /logout` ends the current session. `/profile` edits the display name and the
  [picture](#profile-pictures), manages the RizinOS connection and offers "Log out on all devices"
  (`destroyAllSessions()`).

### Profile pictures

- **Choosing** (`PictureCropper.svelte`, `profilePicture.ts`): the user moves and zooms the photo in a
  square with a circle on it. The browser cuts it out and sends only that, as a new JPEG. The original
  with its details, such as the place, never leaves the device, and formats the server cannot decode
  (HEIC on Linux) work as long as the browser can show them.
- **Saving** (`PUT` and `DELETE /profile/picture`, `server/pictures.ts`): the server only takes square
  images and always encodes them again, to a WebP of 384px in `pictures/` under `DATA_DIR`. The file is
  named after `users.picture_id`, a new random id for every picture. The file before it is deleted.
- **Access** (`/pictures/[id]`): the user, and everyone who is in an album with them. Because the id
  changes with the picture, browsers may cache it for good.
- **Showing**: `Avatar.svelte` everywhere, with the first letter of the name if there is no picture or
  it cannot be loaded. The invite page doesn't show the picture of the owner, since it is open to
  anyone who has the link.
- Deleting a `users` row by hand leaves the picture on disk: delete `pictures/<picture_id>.webp` too.

### Login with RizinOS

RizinOS is an OpenID Connect provider and Yangle a confidential client of it. The contract is in
`apps/backend/docs/oauth-provider.md` of the RizinOS repository.

**Setup.** A RizinOS admin registers the app at `https://rizinos.com/admin`, tab **Login Apps**:
type "Confidential: secret in the Authorization header", scopes `profile` and `email`, callback URL
`<ORIGIN>/login/rizinos/callback` (compared character by character). Put the client id and the
secret, which is shown once, into the environment. For development, register
`http://localhost:5173/login/rizinos/callback` as well; RizinOS then asks for approval every time.

**Flow** (`server/rizinos.ts`). The buttons on `/login` and `/profile` post to a form action, which
stores state, nonce and PKCE verifier in `rizinos_logins`, puts the row's id into a cookie and
sends the browser to RizinOS. `/login/rizinos/callback` takes the row, so every login works once
and only in the browser that started it, and lets `openid-client` check the answer. Then:

| RizinOS user                                               | Result                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| connected to a Yangle account                              | signed in to that account                              |
| unknown, email without an account here                     | new account with that email and the RizinOS name       |
| unknown, email that has an account here                    | connected to that account and signed in                |
| same, but the account is connected to another RizinOS user | sign in by email first, then disconnect in the profile |

- **The email only decides the first login.** RizinOS only signs in users who have confirmed their
  address, so Yangle doesn't check `email_verified`. It trusts RizinOS with this because both apps
  have the same owner: the address opens the account it belongs to, a placeholder from an album
  invite included. This deliberately departs from the advice in the RizinOS contract; don't copy it
  for another provider. From then on `(issuer, subject)` identifies the user, and whoever takes over
  the address at RizinOS doesn't get the connected account.
- After disconnecting, the next login with RizinOS connects the account with that address again.
- A Yangle account has at most one RizinOS account and the other way round. Disconnecting is always
  safe, because signing in by email keeps working.
- The session is Yangle's own. Withdrawing the approval at RizinOS doesn't end it, "Log out on all
  devices" does. Changes of the email address at RizinOS don't reach Yangle.

### Albums and upload

- `/` is the [info page](#info-page), or redirects to `/albums` when signed in. `/albums` puts the
  newest album with unsorted photos on top, then lists owned and shared albums. A button on the
  user's own albums shows how many people they are shared with and opens the list of them
  (`PeopleDialog.svelte`). The addresses in it are only sent to the owner. `/albums/new`
  creates one (name only) and goes straight on to the upload.
- **Album page** (`/albums/[id]`): `nextStep.ts` picks the one thing to do next (add photos, sort,
  settle disagreements, wait for others, download). Below are all photos in the order of their file
  names, with filters in the address (`?show=keep`). "Kept" includes the favorites. "Select" or a
  long press changes many photos at once, and a message offers to undo it. The viewer is a history
  entry of its own (shallow routing), so the back button closes the photo and not the album.
  The page data contains names but no email addresses of other members, and no invite token.
- **Upload** (`/albums/[id]/upload`, `uploadSession.svelte.ts`): the client computes a `sha256Hex()`
  per file, one after the other to spare the memory of a phone, POSTs the hashes to `/upload/check`
  and only sends bytes the server doesn't know yet, one file per request. `storeUpload()` writes the
  original, a ~1600px WebP preview and a ~320px WebP thumbnail, and computes the content hash (exact
  dedup) and dHash. After the last file, `/upload/finish` groups similar shots. Request bodies and
  file fields are validated; malformed input returns a clean 400.
- **Name conflicts**: the same content under a different name prompts which name to keep
  (`/upload/resolve`), the other lands in `photo_name_variants`.
- **Permissions**: `canContribute(getAlbumRole(...))` guards both upload endpoints and the
  "Add photos" button.
- **Deleting** a photo or an album removes the files too. Files are named after their content, so
  the same picture in two albums is one file: `deleteFilesOf()` keeps it until the last photo that
  uses it is gone.
- **HEIC/HEIF input**: decodable only on supported macOS/Windows hosts; Linux returns a per-file
  error asking for JPEG or PNG. Supported hosts also produce a quality-92 JPEG compatibility
  rendition next to the preserved original. Previously stored originals and renditions stay
  downloadable everywhere.
- **Photo serving** (`/photos/[id]/[size]`): auth-gated streaming of thumbnail/preview/original/
  compat with a per-request album membership check (files live outside `static/`).
  `Cache-Control: private, max-age=31536000, immutable`, since the bytes for a content hash never
  change.

### The swipe deck

The make-or-break screen; everything else feeds photos into it. The acceptance bar:

1. Zoom and swipe are never confused (no phantom swipe while pinching, no stuck panning).
2. The current card is interactive the instant the deck opens or advances (no spinner on a
   cached photo).
3. On a phone held sideways the photo keeps as much room as possible.
4. A burst of 20 near-identical shots takes one bracket pass, not 20 judgment calls.
5. Every decision is revisable: nothing here is more permanent than an UPDATE to one `decisions`
   row.

**Data flow.** `albums/[id]/swipe/+page.server.ts` ships the user's undecided photos (excluding
those in unresolved duplicate clusters) ordered by `uploadedAt`, as lean `DeckPhoto` payloads.
`swipeDeck.svelte.ts` holds the session state: `queue` (`queue[0]` is the current card, swiped
cards are spliced out) and a 20-entry `history` undo stack. Decisions are optimistic: the card
leaves immediately and `decisionWriter.ts` saves afterwards in batches (every ~400ms or 5
decisions). It runs one request at a time and only keeps the newest status per photo, so a slow or
repeated request never overwrites a later undo. Without a connection sorting goes on, a notice says
so, and everything is saved once it is back. Leaving the deck hands unsaved decisions to
`freshness.ts`, and the next page loads its data again once they have arrived. Reopening the deck
resumes where you left off, since `load` filters to undecided photos. The queue is a snapshot:
photos added by others appear on the next open.

**Components.** `SwipeSession` (owns the deck state, renders `queue[0]` plus the 2 cards behind),
`SwipeCard` (gestures, zoom/pan, exit animation), `DecisionButtons` (same decision path as
gestures), `DuplicateBracket`, `SessionSummary`, and `prefetchQueue.ts` (sequencing logic,
independent of any component). The frame around them is `Stage`, which the joint decisions use too.

**Gestures.** `@use-gesture/vanilla` in `SwipeCard`. What a movement means is decided by pure,
tested functions in `swipeIntent.ts` and `zoom.ts`:

- One finger at `scale === 1` swipes; the direction (left = discard, right = keep, up = favorite)
  locks after the first ~10px. At `scale > 1` it pans; swiping only re-arms once scale is exactly 1.
  Mode is gated on scale, not heuristics.
- Two fingers always win and cancel any swipe in progress (like iOS Photos).
- Double-tap zooms to ~2.5x at the tap point, and out to 1x again.
- A release decides after `SWIPE_DISMISS_PX`, or for a faster flick after `SWIPE_FLICK_MIN_PX`; the
  card tilts with the drag and shows the mark it is about to get. Thresholds live in `constants.ts`.
- Zoom model: a single `translate3d(...) scale(...)` on the image (GPU layer, never animating
  width/height/top/left), pinch anchored at the finger midpoint, pan clamped to image bounds with
  rubber-band and spring-back, scale clamped to 1-4 with the same treatment. `touch-action: none`
  on the image, because the gesture library owns all touch interpretation.

**Favorite** is a third exit direction: swipe up or tap the heart. `favorite` is its own enum value,
not `keep` plus a flag, so the album page can filter by it.

**Latency (server in Germany, viewers possibly in China).** Three image sizes (thumbnail, preview,
original; originals only at ZIP time). `prefetchQueue.ts` decodes the focused card first, then
warms `PREFETCH_AHEAD_COUNT` (4) upcoming previews with `fetchPriority: 'low'`, at most 2
concurrent. A DPR check avoids fetching 3x pixels on 1x displays. The cached thumbnail, blurred
via CSS, serves as the blur-up placeholder until the preview decodes. A failed preview shows a
retry affordance. A CDN/reverse-proxy cache in front of the origin is the biggest remaining lever
for the transpacific route, but an infra decision outside this repo.

**Orientation.** Plain CSS in `Stage`: on a low landscape screen the buttons move from below the photo
to its right side. There is no setting. With the rotation lock of the phone on, the browser never
reports a landscape screen, so nothing changes.

**Undo.** A persistent button next to the decisions, not between them, and not shake-to-undo (too
easy to trigger by accident). It pops the last `history` entry, the photo flies back in from where it
went, and the reverted status goes through the same writer.

**Progress and end states.** The number of photos left and a thin bar over the whole album, coloured
by decision. The end shows the result for the album, the next step (download, or compare with the
others), the album's wallet with the best photos, and everything that was just sorted.

**Accessibility.** Keyboard: `←` discard, `→` keep, `↑` favorite, `Backspace` or `⌘/Ctrl+Z` undo,
through the same decision path as gestures. Decisions are announced to screen readers, all controls
are real, labelled buttons, card images get `alt={displayName}`, and `prefers-reduced-motion` reduces
fly-out/spring/rotation to an opacity cross-fade.

### Near-duplicate (burst) resolution

Plain swiping is poor for 20 near-identical shots (each feels like a "keep"), so clusters are
resolved before reaching the deck.

- **Clustering** is scoped to the photos of one upload, so an old album photo is never reopened by a
  later scene with a similar layout. Every file arrives in its own request, therefore the client
  names the photos it just uploaded to `/upload/finish` at the end, and `groupSimilarShots()` looks at
  those which this person uploaded within the last day and nobody has sorted yet. It works on the
  stored thumbnails. EXIF capture time (when both exist),
  orientation and aspect ratio gate candidates; dHash is a cheap prefilter; windowed SSIM over
  normalized luminance and a colour-histogram intersection must both pass. Complete-link
  clustering requires every pair to match, preventing `A ≈ B ≈ C` bridge chains. O(n²) within one
  upload, fine at the intended sizes.
- **Bracket**: a cluster of N becomes a single-elimination bracket computed client-side, with no
  new table: its state is derivable from which photos still have `duplicateResolved: false`, so a
  reload recomputes the same bracket. Odd sizes get one bye per round; rounds greedily pair the
  closest dHash fingerprints.
- **UI** (`DuplicateBracket.svelte`, `CompareSlider.svelte`): two photos on top of each other with a
  divider to drag for comparing, and the buttons "Keep left", "Keep both" and "Keep right". Dragging
  never decides anything. Losers get a `delete` decision immediately via the normal decisions path
  (revisable later), the last survivor gets `duplicateResolved: true`. The bar says which group it is
  and how many of its photos are left.
- **Handoff**: resolved survivors and "keep both" pairs are appended to the live deck queue
  without a reload.

### Decisions

Swiping upserts the `decisions` row for `(photoId, currentUser)`; the batched deck writes and
in-deck undo are both callers of that one upsert. The album page shows every photo with its current
decision and lets any of them, including bracket losers, be changed after the fact, one by one in the
viewer or many at once. This is the durable, cross-session undo; in-deck undo is a same-session
convenience on top. `/albums/[id]/review`, a page of its own in the past, redirects there.

**Words.** `decisionMeta.ts` holds the wording. "Discard" is the personal mark that can be taken back
(stored as `status: delete`). "Delete" always means removing a photo from the album for everyone, and
is the only one that asks for confirmation. Whatever can be undone offers "Undo" instead.

### Sharing and permissions

- Invite by email (`album_shares` row; unknown addresses get a placeholder `users` row) or by
  shareable link (`/invite/[token]`). Roles: `contributor` (add and delete photos) and `viewer`
  (decide only). The invite page shows the name of the album and of its owner before signing in, so
  that people know what they are asked to join.
- `/albums/[id]/settings` (owner only): members and their roles, email invite (it says so if the
  email could not be sent), invite link, decision mode, name, deleting the album. Deleting an album cascades through the FKs and also removes its
  files under `storage/`. Revoking a share leaves that user's `decisions` alone so access can be
  re-granted without losing their swipes.
- `independent` mode: everyone has their own `decisions` rows, no coordination.
- `together` mode with `swipe-all-then-resolve`: everyone swipes independently, then
  `/albums/[id]/resolve` (`server/conflicts.ts#listConflicts`) shows only photos where every
  participant has a real decision and they don't all agree. One pick overwrites every
  participant's row (`applyDecisionToAll`), which removes it from the conflict list. Votes are shown
  by name, and everyone sees who still has photos to sort (`unsortedPerMember`).
- API endpoints live under dedicated subpaths (`shares/`, `invite-link/`, `decision-mode/`, `name/`,
  `delete/`, `resolve/apply/`), never beside a page (see the route-collision gotcha below).

### Downloads

- `/albums/[id]/download` shows the user's kept/favorited photos with the size of the ZIP, marks what
  is new since the last download, and says how many photos are not sorted yet. The user picks `?format=original|compatible` when a HEIC compatibility rendition exists.
- `/download/zip` builds a ZIP with `fflate` (pure JS, no native binary), writing chunks to a temp
  file under `storage/zips`, renaming it into place and redirecting to the stable
  `/download/zip/[batchId]`. That route supports `HEAD`, `Range` and `If-Range` with a known
  `Content-Length` and `ETag`, so interrupted downloads resume, and checks album membership and
  batch ownership. Originals are read from disk one at a time.
- `download_batches` goes `pending` → `ready`; on ready, `photo_downloads` is marked for each
  photo × user. This does not confirm the client received every byte. Re-downloading is always
  allowed ("new" is a badge, not a filter).
- Duplicate display names within one ZIP get the photo id appended before the extension.

### Info page

`InfoPage.svelte` is what people see on `/` before they sign in, and on `/about` at any time. It lets
them try the real `SwipeCard` and `CompareSlider` with sample photos (`src/lib/demo/`, sources in its
`CREDITS.md`); nothing of that is sent or stored. Its answers about data are short versions of the
privacy page, so the two have to agree. The name of the operator is only on the legal pages, which
are kept out of search engines on purpose. `static/preview.jpg` is the preview image for shared links.

### Privacy page and imprint

`/privacy` and `/imprint` (`src/routes/(legal)/`) are readable without signing in and linked from
the info, login, invite and profile pages (`SiteLinks.svelte`). The privacy text describes what the code
really does, so update it, including its date, in the same change whenever stored, visible or sent
data changes: tables, files, cookies, browser storage, emails, external links, server logs, or what
deletion removes.

## Data model

The core design decision: nothing is ever deleted from the database when a user "deletes" a
photo from their own perspective — `decisions` just gets a row with `status: delete`, keyed per
`(photo, user)`. That single choice is what makes in-deck undo, changing decisions later, and
independent-vs-together sharing all fall out of the same table for free, instead of needing
separate mechanisms.

| Table                                        | Purpose                                                                                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `users`                                      | keyed by email, with display name and the id of the profile picture                               |
| `magic_links`                                | one-time login tokens + 6-digit codes (5 guesses max), 15 min TTL                                 |
| `sessions`                                   | revocable server-side sessions, 30 day TTL                                                        |
| `rizinos_accounts`                           | RizinOS account (issuer + subject) that signs in to a user, at most one per user                  |
| `rizinos_logins`                             | RizinOS logins under way (state, nonce, PKCE verifier), 30 min TTL, deleted on return             |
| `albums`                                     | owner, name, invite link/role, `decisionMode` (independent/together), `resolveMode`               |
| `album_shares`                               | who an album is shared with + role (`contributor` can add photos, `viewer` can only decide)       |
| `photos`                                     | one row per **unique** image (dedup'd by content hash) per album                                  |
| `photo_name_variants`                        | alternate file names seen for the same content hash                                               |
| `decisions`                                  | **per (photo, user)** status: undecided/keep/delete/favorite — never destructive, always editable |
| `download_batches` / `download_batch_photos` | ZIP generation jobs and their contents                                                            |
| `photo_downloads`                            | per (photo, user) "already downloaded" mark                                                       |

Full schema lives in `src/lib/server/db/schema.ts` (the single source of truth for the data
model).

## Project structure

```
src/
  lib/
    constants.ts        — app-wide constants (timeouts, image sizes, gesture thresholds)
    types.ts             — shared enums/types (DecisionStatus, AlbumRole, ...)
    utils.ts              — small pure helpers used across client+server (hashing, formatting)
    decisionMeta.ts      - the words for decisions, and counting them
    api.ts               - requests from the browser to this app's endpoints
    nextStep.ts          - the one thing to do next in an album
    swipeIntent.ts, zoom.ts - what a gesture means, as pure functions
    profilePicture.ts    - opens and cuts out a profile picture in the browser
    decisionWriter.ts    - saves decisions in batches, with retries
    freshness.ts         - reloads page data after decisions that were still being saved
    toasts.svelte.ts, confirm.svelte.ts - app-wide messages and confirmation dialog
    swipeDeck.svelte.ts, albumPhotos.svelte.ts, uploadSession.svelte.ts - state of one page each
    prefetchQueue.ts     - preview-image prefetch sequencing for the swipe deck
    tones.ts, themeColor.ts - paper colours, and the browser bar that follows them
    demo/                - sample photos of the info page
    components/          - Page, FormPage and Stage (the page frames), SwipeCard, Wallet, ...
    server/
      db/
        schema.ts        — Drizzle schema
        index.ts          — `db` export (drizzle client, opens `bun:sqlite`, enables FK pragma)
      auth.ts              — magic-link + session helpers
      rizinos.ts           - Login with RizinOS: OpenID Connect flow, connecting accounts
      mail.ts               — sends magic-link/share emails (falls back to console.log in dev)
      storage.ts            — local-disk upload storage, thumbnail/preview generation, hashing
      albums.ts              — role/permission checks, album CRUD, sharing, invites
      photos.ts               — photo CRUD, dedup-by-hash lookup, duplicate clustering
      pictures.ts             - profile pictures: saving, removing, who may see them
      decisions.ts             — per-user decision upserts
      conflicts.ts              — `together` mode's swipe-all-then-resolve conflict query
      downloads.ts               — ZIP download batches + per-photo download tracking
  routes/                — SvelteKit routes (pages + API endpoints)
  hooks.server.ts        — reads session cookie → `event.locals.user`
storage/ (or DATA_DIR)   - data directory (local.db, originals/previews/thumbnails/pictures/zips); `data/` is gitignored
drizzle/                 — generated SQL migrations
```

One SvelteKit gotcha worth knowing before adding routes: a directory containing both a
`+page.svelte`/`+page.server.ts` **and** a `+server.ts` gets _every_ HTTP method captured by
`+server.ts` — if it only exports `POST`, a `GET` to that same path 405s instead of falling
through to render the page. This project avoids it by never co-locating an API endpoint with a
page in the same directory (API endpoints live in a dedicated subpath, e.g.
`albums/[id]/shares/+server.ts` next to `albums/[id]/+page.svelte`, not inside it).

## Design language

Think of a stack of prints fresh from the photo lab: you go through them at the table, mark them with
a grease pencil and put the good ones back in their wallet. A magpie flies off with the best.

- **App mark.** The magpie carrying a photograph lives in `components/logo.svg`, which the app header
  uses. The favicon (`static/favicon.svg`) is a simpler drawing of it for small sizes and turns sky blue
  in a dark browser. The install icons are renditions of it on white.
- **Corners or round.** Photos and paper have sharp corners. Everything to press is round and in ink.
  No cards, no grey boxes, no shadows except under prints.
- **Photos are prints** (`.print`): a white edge and their own proportions. In lists they lie in rows of
  equal height (`.sheet`) instead of being cropped to squares.
- **Albums are wallets** (`Wallet.svelte`) in one of five paper colours. The colour depends on the id
  (`albumTone` in `tones.ts`), so it is the same for everyone. Inside an album it fills the top of the
  page. Where the wallet itself is shown, it lies on another colour (`toneBehind`).
- **Paper colours fill whole areas from edge to edge** (`.flood`), always with dark text, in both colour
  schemes. Below them the page is white, or dark if the device is.
- **Decisions are grease pencil** (`WaxMark.svelte`): green keeps, red discards, yellow is a favorite,
  always together with the shape of the mark. While swiping, the finger draws it. Small marks on
  buttons, filters and votes are `Mark.svelte`.
- **Three frames.** `Page` for lists and forms, `FormPage` for what people see before they know Yangle,
  `Stage` for one photo at a time: always dark and full screen, with the controls in reach of the thumb.
- **Two fonts.** Special Gothic Expanded One for titles and names of albums, Special Gothic for the rest.
- **One main action per screen**, as a filled button.
- **Plain words** that say what happens. See "Words" under [Decisions](#decisions).

The core interaction (binary keep-or-discard decision) is a yin-yang metaphor, so one
deliberate visual nod reinforces it without turning the UI kitschy: the near-duplicate
resolution screen's split-screen divider is a curved S-line (literally the yin-yang boundary
shape), not a straight one; its midpoint follows the drag and its control points scale with the
drag offset instead of flattening at the extremes. Deliberately kept to just this one spot for the
MVP: there is no yin-yang imagery in navigation, icons or the logo.

## Status / roadmap

All planned MVP features are built. `TODO.md` lists what is still open (device testing, platform
gaps, deferred scope).
