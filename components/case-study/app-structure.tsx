/* ============================================================
   An app's structure, drawn as a high-fidelity wireframe
   (AppStructureDiagram), and the numbered notes that explain it
   (Legend).

   Two phones: the home screen, with its top bar (1) and tab bar (2)
   outlined, and the same screen with the side menu open (3). Each
   phone draws everything inside its own screen, so nothing sits
   over another element or spills out of the frame. From sm the two
   phones stand side by side; on a phone they are a swipe strip,
   one phone at a time (Figma: Website · Mobil düzeltmeler, board 07).

   All sizes are in units of a 260 px wide phone, as cqw of the
   phone, so the wireframe scales as one picture.
   ============================================================ */
import type { CSSProperties } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { AppStructure, LegendItem } from "@/lib/case-study/types";
import { getDict } from "@/lib/i18n/dictionary";
import { SwipeScroller } from "@/components/ui/swipe-scroller";
import { Reveal } from "@/components/ui/reveal";
import { H, type HeadingLevel } from "@/components/case-study/heading";

const ACCENT = "var(--case-accent, #EAB308)";
const ACCENT_INK = "var(--case-accent-ink, #0A0A0A)";
/** the phone the wireframe is drawn for, in px */
const PHONE_W = 260;
const PHONE_H = 540;
/** seconds between the two phones as they come in */
const PHONE_STAGGER = 0.1;

/** n units of the 260 px phone, as a share of the phone's width */
const u = (n: number) => `${((n * 100) / PHONE_W).toFixed(3)}cqw`;

function fill(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? "");
}

export function AppStructureDiagram({ data, locale }: { data: AppStructure; locale: Locale }) {
  const t = getDict(locale).cs;
  const tabs = data.tabs[locale];
  const menu = data.menu[locale];
  const values = { picker: data.picker, tabs: tabs.join(", "), menuTitle: data.menuTitle[locale], menu: menu.join(", ") };
  const phones = [
    { key: "home", caption: t.ia.home, label: fill(t.ia.homeLabel, values), open: false },
    { key: "menu", caption: t.ia.menuOpen, label: fill(t.ia.menuLabel, values), open: true },
  ];
  return (
    <figure className="m-0 w-full">
      {/* phones: a strip that runs to the screen edges, one phone centred at a time; from sm two columns */}
      <SwipeScroller
        items=":scope > *"
        role="group"
        aria-label={t.ia.screens}
        focusable
        dots={{ count: phones.length, label: t.ia.screens, dotLabel: t.slide, className: "sm:hidden" }}
        className="no-bar flex snap-x snap-mandatory gap-5 overflow-x-auto max-sm:overflow-y-hidden mx-[calc(50%-50vw)] px-[calc(50vw-50%)] pb-6 pt-2 sm:mx-auto sm:grid sm:max-w-[600px] sm:grid-cols-2 sm:gap-[5%] sm:overflow-visible sm:px-0"
      >
        {phones.map((p, i) => (
          <Reveal key={p.key} delay={i * PHONE_STAGGER} className={`w-[68vw] max-w-[270px] shrink-0 snap-center snap-always sm:w-auto sm:max-w-none ${i ? "sm:mt-[12%]" : ""}`}>
            <figure className="m-0 flex flex-col items-center gap-3">
              <Phone data={data} locale={locale} open={p.open} label={p.label} />
              <figcaption className="text-xs font-medium opacity-60">{p.caption}</figcaption>
            </figure>
          </Reveal>
        ))}
      </SwipeScroller>
    </figure>
  );
}

function Mark({ n, style }: { n: number; style: CSSProperties }) {
  return (
    <span
      className="tabular absolute z-20 grid place-items-center rounded-full font-bold leading-none"
      style={{ width: u(24), height: u(24), fontSize: u(12), background: ACCENT, color: ACCENT_INK, boxShadow: `0 0 0 ${u(3)} #fff`, ...style }}
    >
      {n}
    </span>
  );
}

/** an accent outline around the part a number names, drawn inside the screen */
function Ring({ style }: { style: CSSProperties }) {
  return <span className="pointer-events-none absolute z-10" style={{ border: `${u(2)} solid ${ACCENT}`, ...style }} />;
}

/** a grey bar standing in for a line of text */
function Line({ w, h = 8, tone = "#E3E7EC", style }: { w: number | string; h?: number; tone?: string; style?: CSSProperties }) {
  return <span className="block shrink-0" style={{ width: typeof w === "number" ? u(w) : w, height: u(h), borderRadius: u(h / 2), background: tone, ...style }} />;
}

function Phone({ data, locale, open, label }: { data: AppStructure; locale: Locale; open: boolean; label: string }) {
  const tabs = data.tabs[locale];
  const active = data.active ?? 0;
  return (
    // the outer box is the size container; cqw inside it is a share of the phone (an element's own cqw would read its parent's width)
    <div role="img" aria-label={label} className="relative w-full [container-type:inline-size]" style={{ aspectRatio: `${PHONE_W} / ${PHONE_H}` }}>
      <div
        aria-hidden
        className="absolute inset-0 bg-white"
        style={{ borderRadius: u(44), boxShadow: `0 0 0 1px rgba(10,10,10,0.12), 0 ${u(24)} ${u(48)} ${u(-20)} rgba(10,10,10,0.3)` }}
      />
      <div aria-hidden className="absolute overflow-hidden bg-[#F2F5F8] text-ink" style={{ inset: u(7), borderRadius: u(37) }}>
        {/* status bar */}
        <div className="absolute flex items-center justify-between font-semibold" style={{ left: u(22), right: u(20), top: u(12), height: u(24), fontSize: u(11) }}>
          9:41
          <span className="flex" style={{ gap: u(4) }}>
            <span className="bg-ink" style={{ width: u(16), height: u(9), borderRadius: u(2.5) }} />
            <span className="bg-ink" style={{ width: u(20), height: u(9), borderRadius: u(2.5) }} />
          </span>
        </div>

        {/* top bar: menu icon, exam picker, profile */}
        <div className="absolute flex items-center" style={{ left: u(16), right: u(16), top: u(48), height: u(32), gap: u(8) }}>
          <span className="grid shrink-0 place-items-center bg-ink" style={{ width: u(32), height: u(32), borderRadius: u(10) }}>
            <span className="block bg-white" style={{ width: u(14), height: u(1.6), boxShadow: `0 ${u(-4.5)} 0 #fff, 0 ${u(4.5)} 0 #fff` }} />
          </span>
          <span className="flex items-center border border-ink/14 bg-white font-semibold" style={{ height: u(28), gap: u(6), padding: `0 ${u(10)} 0 ${u(12)}`, borderRadius: u(14), fontSize: u(12) }}>
            {data.picker}
            <span className="h-0 w-0 border-x-transparent border-t-ink" style={{ borderLeftWidth: u(3.5), borderRightWidth: u(3.5), borderTopWidth: u(4.5) }} />
          </span>
          <span className="ml-auto shrink-0 rounded-full bg-[#D5DAE0]" style={{ width: u(28), height: u(28) }} />
        </div>

        {/* greeting */}
        <div className="absolute flex flex-col" style={{ left: u(18), top: u(98), gap: u(8) }}>
          <Line w={130} h={14} tone="rgba(10,10,10,0.82)" />
          <Line w={90} />
        </div>

        {/* today's goal, with progress */}
        <div className="absolute flex flex-col bg-white" style={{ left: u(12), right: u(12), top: u(142), height: u(92), borderRadius: u(18), padding: u(14), gap: u(7) }}>
          <Line w={80} h={9} tone="rgba(10,10,10,0.68)" />
          <Line w={120} h={7} />
          <span className="relative mt-auto block overflow-hidden bg-[#EDF0F3]" style={{ height: u(8), borderRadius: u(4) }}>
            <span className="absolute inset-y-0 left-0 w-3/5" style={{ background: ACCENT, borderRadius: u(4) }} />
          </span>
          <Line w={40} h={6} />
        </div>

        {/* continue: two lessons */}
        <Line w={70} h={9} tone="rgba(10,10,10,0.55)" style={{ position: "absolute", left: u(18), top: u(250) }} />
        {[0, 1].map((i) => (
          <div key={i} className="absolute flex items-center bg-white" style={{ left: u(12), right: u(12), top: u(268 + i * 72), height: u(62), borderRadius: u(16), padding: u(10), gap: u(10) }}>
            <span className="relative grid shrink-0 place-items-center" style={{ width: u(42), height: u(42), borderRadius: u(12), background: i ? "#DCE1E7" : "#CFD6DE" }}>
              <span className="h-0 w-0 border-y-transparent border-l-white" style={{ borderTopWidth: u(6), borderBottomWidth: u(6), borderLeftWidth: u(10), marginLeft: u(3) }} />
            </span>
            <span className="flex flex-1 flex-col" style={{ gap: u(7) }}>
              <Line w={100} tone="rgba(10,10,10,0.66)" />
              <Line w={70} h={7} />
            </span>
            <span className="shrink-0 rounded-full bg-[#EDF0F3]" style={{ width: u(20), height: u(20) }} />
          </div>
        ))}

        {/* tab bar */}
        <div className="absolute inset-x-0 bottom-0 border-t border-ink/6 bg-white" style={{ height: u(72) }}>
          <div className="grid grid-cols-4" style={{ padding: `${u(10)} ${u(8)} 0` }}>
            {tabs.map((tab, i) => (
              <span key={tab} className={`flex min-w-0 flex-col items-center text-center leading-tight ${i === active ? "font-semibold text-ink" : "font-medium text-[#6B6F77]"}`} style={{ gap: u(4), fontSize: u(8.5) }}>
                <span className="block" style={{ width: u(20), height: u(20), borderRadius: u(6), background: i === active ? ACCENT : "#C9CED6" }} />
                <span className="w-full truncate px-[2%]">{tab}</span>
              </span>
            ))}
          </div>
          <span className="absolute left-1/2 -translate-x-1/2 bg-ink" style={{ bottom: u(8), width: u(96), height: u(4), borderRadius: u(2) }} />
        </div>

        {open ? <Drawer data={data} locale={locale} /> : (
          <>
            <Ring style={{ left: u(8), right: u(8), top: u(42), height: u(44), borderRadius: u(16) }} />
            <Mark n={1} style={{ right: u(10), top: u(32) }} />
            <Ring style={{ left: u(4), right: u(4), bottom: u(22), height: u(50), borderRadius: u(14) }} />
            <Mark n={2} style={{ right: u(10), bottom: u(62) }} />
          </>
        )}

        {/* the dynamic island stays on top of everything */}
        <span className="absolute left-1/2 z-30 -translate-x-1/2 bg-ink" style={{ top: u(10), width: u(76), height: u(22), borderRadius: u(11) }} />
      </div>
    </div>
  );
}

/** the side menu, open over the dimmed home screen */
function Drawer({ data, locale }: { data: AppStructure; locale: Locale }) {
  return (
    <>
      <span className="absolute inset-0 z-10 bg-ink/40" />
      <div className="absolute inset-y-0 left-0 z-10 bg-ink text-white" style={{ width: "78%" }}>
        {/* profile */}
        <div className="absolute flex items-center" style={{ left: u(18), top: u(52), gap: u(10) }}>
          <span className="shrink-0 rounded-full bg-[#3A3D42]" style={{ width: u(36), height: u(36) }} />
          <span className="flex flex-col" style={{ gap: u(6) }}>
            <Line w={80} h={9} tone="rgba(255,255,255,0.85)" />
            <Line w={56} h={7} tone="rgba(255,255,255,0.3)" />
          </span>
        </div>
        <p className="absolute m-0 font-medium text-white/60" style={{ left: u(18), top: u(110), fontSize: u(10) }}>{data.menuTitle[locale]}</p>
        <ul className="absolute m-0 flex list-none flex-col p-0" style={{ left: u(10), right: u(10), top: u(130) }}>
          {data.menu[locale].map((item, i) => (
            <li key={item} className="flex items-center font-medium" style={{ height: u(36), marginBottom: u(6), padding: `0 ${u(10)}`, gap: u(10), borderRadius: u(10), fontSize: u(12), background: i === 0 ? "rgba(255,255,255,0.08)" : undefined }}>
              <span className="shrink-0 bg-white/30" style={{ width: u(18), height: u(18), borderRadius: u(6) }} />
              <span className="truncate">{item}</span>
            </li>
          ))}
        </ul>
        <span className="absolute bg-white/10" style={{ left: u(18), right: u(18), top: u(312), height: 1 }} />
        <span className="absolute flex items-center" style={{ left: u(28), top: u(330), gap: u(10) }}>
          <span className="bg-white/20" style={{ width: u(18), height: u(18), borderRadius: u(6) }} />
          <Line w={60} tone="rgba(255,255,255,0.3)" />
        </span>
        <Ring style={{ left: u(4), right: u(4), top: u(102), height: u(198), borderRadius: u(14) }} />
        <Mark n={3} style={{ right: u(10), top: u(92) }} />
      </div>
    </>
  );
}

/* A legend's marks take the colours of the marks on its diagram: the section sets these two variables
   when its diagram is not numbered in the accent colour (see BRAND_MARKS in bands.tsx). */
const LEGEND_MARK = `var(--legend-mark, ${ACCENT})`;
const LEGEND_MARK_INK = `var(--legend-mark-ink, ${ACCENT_INK})`;

/** Numbered notes under hairlines; the numbers match the marks on the diagram. */
export function Legend({ items, itemLevel }: { items: LegendItem[]; itemLevel: HeadingLevel }) {
  return (
    <ol className="flex flex-col border-b border-current/12">
      {items.map((it, i) => (
        <Reveal as="li" key={it.title} delay={i * 0.07} className="flex items-start gap-5 border-t border-current/12 py-6">
          <span aria-hidden className="tabular grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold" style={{ background: LEGEND_MARK, color: LEGEND_MARK_INK }}>
            {i + 1}
          </span>
          <div className="min-w-0">
            <H level={itemLevel} className="text-lg font-semibold leading-snug tracking-tight">
              {it.title}
            </H>
            <p className="mt-1 text-[0.9375rem] leading-relaxed opacity-70">{it.text}</p>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
