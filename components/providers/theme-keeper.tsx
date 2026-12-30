"use client";

import { useLayoutEffect } from "react";
import { keepTheme } from "@/lib/theme";

/** Keeps the page on the visitor's theme (lib/theme.ts). Renders nothing. */
export function ThemeKeeper() {
  useLayoutEffect(() => keepTheme(), []);
  return null;
}
