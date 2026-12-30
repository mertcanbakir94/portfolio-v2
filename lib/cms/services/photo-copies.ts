/* ============================================================
   The small sizes of a photograph, stored ready to send. The rows
   of the home page show every photo at once; when each size was made
   from its file, the first visit after a release waited for more than
   20 MB from the database. A new photo gets its sizes when it is added
   (photos.ts); one added before that keeps each size the first time it
   is made (app/panel/media/file/[...key]/route.ts).
   ============================================================ */
import { listPhotos } from "@/lib/cms/content";
import type { CmsStore, StoredFile } from "@/lib/cms/store/types";
import { PHOTO_COPY_WIDTHS, isPhotoKey, photoCopyKey } from "@/lib/image-sizes";
import { resizeImage } from "@/lib/site-content/resize-image";

const isCopied = (key: string, width: number | null): width is number => width !== null && isPhotoKey(key) && PHOTO_COPY_WIDTHS.includes(width);

/** `key` at `width` when it is stored ready to send. */
export async function readCopy(store: CmsStore, key: string, width: number | null): Promise<StoredFile | null> {
  return isCopied(key, width) ? store.readFile(photoCopyKey(key, width)) : null;
}

/** Store every small size of a new photo. */
export async function storeCopies(store: CmsStore, key: string, photo: StoredFile): Promise<void> {
  for (const width of PHOTO_COPY_WIDTHS) await store.putFile(photoCopyKey(key, width), await resizeImage(photo, width));
}

/** One after the other: the database is busy with the visitor's photos at that moment. */
let queue: Promise<void> = Promise.resolve();

/**
 * Keep a size that was just made. Only for a photo the panel lists: for any other file (deleted meanwhile,
 * a made-up address) nothing is stored. A failure is the caller's; the size is then kept the next time it is made.
 */
export function keepCopy(store: CmsStore, key: string, width: number | null, image: StoredFile): Promise<void> {
  if (!isCopied(key, width)) return Promise.resolve();
  const turn = queue.then(async () => {
    if ((await listPhotos(store)).some((photo) => photo.key === key)) await store.putFile(photoCopyKey(key, width), image);
  });
  queue = turn.catch(() => undefined);
  return turn;
}
