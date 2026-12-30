"use client";
/* next/image loader (next.config.ts → images.loaderFile). Site images are resized by their own
   routes (see lib/image-sizes.ts and lib/site-content/resize-image.ts) instead of Vercel's image
   optimizer, whose free monthly quota of transformations ran out. */
import { sizedImageUrl } from "@/lib/image-sizes";

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  return sizedImageUrl(src, width);
}
