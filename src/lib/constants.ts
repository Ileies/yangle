// Auth
export const MAGIC_LINK_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const MAGIC_LINK_RESEND_COOLDOWN_MS = 60 * 1000; // 1 minute between requests per email
export const LOGIN_CODE_LENGTH = 6;
export const LOGIN_CODE_MAX_ATTEMPTS = 5; // wrong guesses before a link's code stops working
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const SESSION_COOKIE = 'session';
export const RIZINOS_LOGIN_TTL_MS = 30 * 60 * 1000; // 30 minutes, as long as RizinOS waits for the user
export const RIZINOS_LOGIN_COOKIE = 'rizinos_login';

// Image pipeline. Three sizes per photo:
//  - thumbnail: grid views and the duplicate-resolution split screen
//  - preview:   the swipe deck itself (what you zoom into) - sized for a phone screen at
//               typical DPR, not the megapixel original, so it stays fast on a slow link
//  - original:  untouched, only fetched for the final ZIP download
export const THUMBNAIL_MAX_PX = 320;
export const PREVIEW_MAX_PX = 1600;
export const IMAGE_QUALITY = 82;
// Profile pictures are square. Enough for the print on the profile page on a sharp screen.
export const PICTURE_PX = 384;

// Swipe deck prefetching: how many photos ahead of the current one to have in-memory
// preview images ready for, fetched only while the current photo isn't itself still loading.
export const PREFETCH_AHEAD_COUNT = 4;

// Swipe gesture tuning
export const SWIPE_DISMISS_PX = 120;
export const SWIPE_DISMISS_VELOCITY = 0.5; // px/ms
export const SWIPE_FLICK_MIN_PX = 24; // a flick shorter than this is a twitch, not a decision
export const ZOOM_MIN_SCALE = 1;
export const ZOOM_MAX_SCALE = 4;
export const DOUBLE_TAP_SCALE = 2.5;
