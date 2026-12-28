# Yangle: open work

Everything that is built is documented in `README.md` (features, design, data model). This file
only tracks what is still open, plus deliberate deferrals so gaps read as decisions, not
oversights. See `CLAUDE.md` for operational gotchas when working in this repo.

## Open: verification

- [ ] **Bun.Image migration checks**: duplicate grouping across colour profiles, portrait
      orientation, preview/thumbnail generation, and compatibility (JPEG) downloads. General
      Bun.Image functionality has been tested by the user, these targeted cases have not.
- [ ] **HEIC decode performance** on a supported macOS/Windows host under real upload volume.
- [ ] **Gestures on real devices** (a mid-range Android and an iPhone; emulation does not reproduce
      touch timing quirks or memory pressure). Swiping, pinching, panning, direction lock and undo
      have been checked with emulated touch input in Chrome, never for real gesture feel. The same
      goes for the photo viewer (leafing, pulling down to close), the comparison slider, the long
      press on the album page, the sample deck on the info page, and cutting out a profile picture.
  - Orientation: with the rotation lock on nothing changes, without it the buttons of the deck move
    to the right side of a phone held sideways.
  - Uploading a few hundred photos from a phone: memory while checking them, and whether the screen
    stays on (wake lock).
  - Performance targets:
    - Card-to-card advance under 100ms on a mid-range Android when the next preview is prefetched
      (otherwise the blur-up thumbnail shows immediately, never a blank frame).
    - Gesture-to-visual feedback is same-frame (no debounce/throttle on the drag handler).
  - Test conditions: wifi and throttled mobile data; a large album (150-200+ photos, several
    burst clusters) to confirm the prefetch cache and the 20-entry `history` cap do not grow
    unbounded under load.
  - Tune `SWIPE_DISMISS_PX`, `SWIPE_DISMISS_VELOCITY`, `ZOOM_MIN_SCALE` and `ZOOM_MAX_SCALE` in
    `constants.ts`: still placeholder values.

## Open: features and platform gaps

- [ ] **HEIC/HEIF and AVIF uploads on Linux**: restore once Bun ships a suitable codec (currently
      macOS/Windows only; Linux gives a per-file error asking for JPEG/PNG).
- [ ] **CDN/reverse-proxy cache** in front of the origin (e.g. Cloudflare free tier): the biggest
      lever for the Germany-to-China latency problem. Infra decision, outside this repo.

## Ideas, not asked for

- Read-only "merge view" for `independent` albums showing where participants agree (a diff query
  over `decisions`, no new mechanism).
- Deleting your account and the ZIP files in the app. The info and privacy pages ask people to write an
  email for that.

## Decided against (2026-12-24)

- **Live updates for shared albums** (`live` resolve mode, live-updating swipe queue): not built.
  Everybody swipes everything and conflicts are resolved at the end.
- **Yin-yang branding**: no yin-yang imagery in the logo, icons, navigation or behind the
  keep/delete zones.

## Deliberately out of scope for the MVP

- **Video support**: photos only.
- **Storage garbage collection**: deleting an album/photo already removes DB rows and on-disk
  files. A periodic "sweep files with no matching DB row" job is a possible backstop once real
  usage shows it is needed.
- **Route, database and browser tests**: `bun test` only covers pure logic (burst similarity,
  duplicate pairing, byte ranges, etc.). Add playwright or similar once the swipe-deck gesture
  logic stabilizes, since it is the most likely part to regress silently.
- **Production process management**: the deploy script assumes an existing systemd service
  `yangle`; add process and reverse-proxy configuration once those settings are settled.
- **Admin/moderation tooling**: not needed at family-and-friends scale.
- **Accessibility pass** beyond what is built (keyboard, labelled buttons, reduced motion): proper
  screen reader support for the swipe deck is a real gap for a gesture-heavy UI, deferred past
  the MVP given the target audience.
