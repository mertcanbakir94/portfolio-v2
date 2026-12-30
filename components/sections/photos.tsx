import type { Locale } from "@/lib/i18n/config";
import { getSiteContent, getSiteDict } from "@/lib/site-content/server";
import { toView, visiblePhotos } from "@/lib/photos";
import { PhotoRows } from "@/components/photos/photo-rows";

/**
 * Photographs taken outside of work: a quiet strip on the page's own grey. Not in the navigation. The photos and the copy come from the panel ("Fotoğraflar").
 */
export async function Photos({ locale }: { locale: Locale }) {
  const photos = visiblePhotos((await getSiteContent()).photos, process.env.VERCEL_ENV === "production");
  if (photos.length === 0) return null;
  const { photos: labels } = await getSiteDict(locale);

  return (
    <section id="photos" aria-labelledby="photos-title" className="on-page text-fg">
      <PhotoRows photos={photos.map((photo) => toView(photo, locale))} labels={labels} />
    </section>
  );
}
