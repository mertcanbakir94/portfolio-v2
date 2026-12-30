"use client";
/* ============================================================
   Discourages copying the site's images: no context menu
   ("Save image as…", "Copy image") and no dragging on media, and
   Cmd/Ctrl+S does not save the page with its images. CSS in
   globals.css adds no selection and no iOS long-press menu.
   This raises the bar; it cannot stop screenshots or devtools.
   ============================================================ */
import { useEffect } from "react";

const MEDIA = "img, picture, video, canvas, svg image, [data-protect-media]";

function onMedia(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(MEDIA) !== null;
}

export function ImageGuard() {
  useEffect(() => {
    const blockOnMedia = (event: Event) => {
      if (onMedia(event.target)) event.preventDefault();
    };
    const blockSave = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") event.preventDefault();
    };
    document.addEventListener("contextmenu", blockOnMedia);
    document.addEventListener("dragstart", blockOnMedia);
    document.addEventListener("keydown", blockSave);
    return () => {
      document.removeEventListener("contextmenu", blockOnMedia);
      document.removeEventListener("dragstart", blockOnMedia);
      document.removeEventListener("keydown", blockSave);
    };
  }, []);

  return null;
}
