import { Fragment } from "react";
import { leftSpace, opticalMargin } from "@/lib/optical-margin";

/** A space that gives back what the word after it is pulled left by, so the gap between words stays the same. */
export function OpticalSpace({ before }: { before: string }) {
  return <span style={{ wordSpacing: `${leftSpace(before)}em` }}> </span>;
}

/**
 * Big text whose every line starts exactly on the container's edge, wherever it wraps.
 * Each word is pulled left by the empty space in front of its first letter. Inside a line the space
 * before the word gives that back; at a line break that space disappears, so the pull stays.
 */
export function OpticalText({ text }: { text: string }) {
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && <OpticalSpace before={word} />}
      <span style={opticalMargin(word)}>{word}</span>
    </Fragment>
  ));
}
