/* next/image for case-study media. Images of a locked case study (tagged by the server, see
   lib/site-content/protected-media.ts) load straight from their own URL, unoptimized: they are
   served only with the visitor's unlock cookie, which Next's optimizer does not send.
   A mockup on a light ground has a cut-out for the dark theme (lib/case-study/dark-variants.ts): both are in
   the markup and CSS shows one, so the page needs no script to pick. Images load lazily, and a
   browser does not fetch a lazy image that is not displayed.
   No hooks, so it renders on the server page and inside the client sheet alike. */
import Image, { type ImageProps } from "next/image";
import { darkVariantOf } from "@/lib/case-study/dark-variants";
import { isLockedSrc, withoutMark } from "@/lib/site-content/protected-media";

export function CaseImage({ src, unoptimized, alt, className = "", ...rest }: ImageProps) {
  if (typeof src !== "string") return <Image {...rest} alt={alt} src={src} className={className} unoptimized={unoptimized} />;
  const shared = { ...rest, alt, unoptimized: unoptimized || isLockedSrc(src) };
  const path = withoutMark(src);
  const dark = darkVariantOf(path);
  if (!dark) return <Image {...shared} alt={alt} src={path} className={className} />;
  return (
    <>
      <Image {...shared} alt={alt} src={path} className={`${className} dark:hidden`} />
      <Image {...shared} alt={alt} src={dark} className={`${className} hidden dark:block`} />
    </>
  );
}
