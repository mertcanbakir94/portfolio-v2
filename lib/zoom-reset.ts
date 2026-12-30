/** Below this the page counts as its own size: Safari can come to rest a hair above 1. */
const ZOOMED_ABOVE = 1.01;

export function isZoomed(scale: number): boolean {
  return scale > ZOOMED_ABOVE;
}

/**
 * The viewport contents that bring a zoomed page in iOS Safari back to 1, to be set one after the other.
 * Setting the same limits again does nothing: Safari keeps a scale the visitor chose. But a page resting at its
 * minimum scale follows that minimum when it changes (WebPage::viewportConfigurationChanged in WebKit). So the
 * present scale is first made the minimum, which moves nothing, and then the page's own content is put back.
 * `initial-scale` has to be left out of the first step: with it Safari never takes a minimum above 1.
 */
export function resetSteps(scale: number, content: string): [string, string] {
  return [`width=device-width, minimum-scale=${scale}, maximum-scale=${scale}`, content];
}
