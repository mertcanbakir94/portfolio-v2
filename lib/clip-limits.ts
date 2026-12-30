/** The one video type the site plays: every browser does, Safari included. */
export const CLIP_MIME = "video/mp4";
/**
 * Largest clip. It travels whole through one Vercel function, both ways, and those stop at 4.5 MB.
 * The panel's browser code makes a video fit (components/panel/media/clip/); the server checks it again.
 */
export const CLIP_MAX_BYTES = 4 * 1024 * 1024;
