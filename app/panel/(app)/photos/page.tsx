import type { Metadata } from "next";
import { Suspense } from "react";
import { isLive } from "@/components/panel/photos/photo-model";
import { PhotosView } from "@/components/panel/photos/photos-view";
import { getCurrentRelease, getSettings, listPhotos, currentPhoto } from "@/lib/cms/content";
import { PHOTOS_PAGE } from "@/lib/cms/i18n/photos";
import { panelPrefs } from "@/lib/cms/i18n/server";
import { LIMITS } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";

/** The photographs on the public home page. */
const SITE_ANCHOR = "#photos";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await panelPrefs();
  return { title: PHOTOS_PAGE[lang].title };
}

export default async function PhotosPage() {
  const store = await cms();
  const [photos, settings, release] = await Promise.all([listPhotos(store), getSettings(store), getCurrentRelease(store)]);
  const published = (release?.data.snapshot.photos ?? []).map(currentPhoto);
  // The view reads ?photo=<id> itself (useSearchParams): the translation report links to a photo with it.
  return (
    <Suspense>
      <PhotosView
        items={photos.map((photo) => ({ photo, isLive: isLive(photo, published) }))}
        siteUrl={`${settings.url.replace(/\/+$/, "")}/${SITE_ANCHOR}`}
        limits={{ photos: LIMITS.photos, place: LIMITS.photoPlace, gear: LIMITS.photoGear, focal: LIMITS.photoFocal }}
      />
    </Suspense>
  );
}
