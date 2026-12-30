"use client";

import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";
import { usePanel } from "@/components/panel/shell/panel-context";
import { cx } from "@/components/panel/ui/cx";
import { Badge, Card } from "@/components/panel/ui/display";
import { Switch } from "@/components/panel/ui/form";
import { LocaleColumns, LocalizedText, localeCompleteness } from "@/components/panel/ui/localized";
import { Icon } from "@/components/panel/ui/icon";
import { fill } from "@/lib/cms/i18n";
import { FIELD_LABELS, FIELD_HINTS, PROJECTS } from "@/lib/cms/i18n/projects";
import { setField, setTextField, withHeroArt, withoutHeroArt } from "@/lib/cms/projects-editor";
import { LIMITS, type Localized, type MediaRef } from "@/lib/cms/schema";
import { ImageField } from "./image-field";
import { fallbackTheme, type ProjectThemeRecord } from "@/lib/cms/theme";
import { CoverPlaceholder } from "./project-cover";
import { ThemeCard } from "./theme-card";
import type { MediaOption, ProjectCover } from "./types";

type CoverSlot = "src" | "wideSrc";

/** Pixel size the preview reserves before the image loads (the box itself follows the ratio). */
const PREVIEW_SIZE: Record<CoverSlot, { width: number; height: number }> = {
  src: { width: 800, height: 600 },
  wideSrc: { width: 1400, height: 600 },
};

interface CoverCardProps {
  slot: CoverSlot;
  name: string;
  ratio: string;
  /** Where the site uses this cover, e.g. "Proje kartı". */
  use: string;
  cover: ProjectCover;
  title: string;
  subtitle?: string;
  media: MediaOption[];
  onChange: (cover: ProjectCover) => void;
}

function CoverCard({ slot, name, ratio, use, cover, title, subtitle, media, onChange }: CoverCardProps) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.cover;
  const src = cover[slot];
  const previewLabel = fill(c.preview, { name });

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-label-md text-text-strong-950">{name}</h3>
        <Badge>{ratio}</Badge>
        <p className="ml-auto text-paragraph-xs text-text-sub-600">{use}</p>
      </div>
      <div className={cx("overflow-hidden rounded-12 bg-bg-weak-50", slot === "src" ? "aspect-4/3" : "aspect-21/9")}>
        {src ? (
          <img src={src} alt={previewLabel} width={PREVIEW_SIZE[slot].width} height={PREVIEW_SIZE[slot].height} loading="lazy" decoding="async" className="size-full object-cover" />
        ) : (
          <CoverPlaceholder cover={cover} title={title} subtitle={subtitle} label={previewLabel} />
        )}
      </div>
      <ImageField
        name={name}
        src={src}
        media={media}
        emptyText={c.none}
        emptyNote={c.drawn}
        onPick={(item) => onChange({ ...cover, [slot]: item.url })}
        onRemove={() => onChange(setField(cover, slot, undefined))}
      />
    </Card>
  );
}

const EMPTY_TEXT: Localized = { en: "", tr: "" };

export interface CoverTabProps {
  cover: ProjectCover;
  title: Localized;
  media: MediaOption[];
  onChange: (cover: ProjectCover) => void;
  /** The device render beside the title in the case study's hero. */
  heroArt?: MediaRef;
  onHeroArtChange: (heroArt: MediaRef | undefined) => void;
  /** The case study's layout: its colours are edited only for "bands", the one layout that uses them. */
  layout?: string;
  theme?: ProjectThemeRecord;
  onThemeChange: (theme: ProjectThemeRecord) => void;
}

/** "Vaka sayfası görseli": the render beside the title at the top of the case study, and its alt text. */
function HeroArtCard({ heroArt, media, onChange }: { heroArt?: MediaRef; media: MediaOption[]; onChange: (heroArt: MediaRef | undefined) => void }) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.cover;
  return (
    <Card className="flex min-w-0 flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-label-md text-text-strong-950">{c.hero}</h3>
        <p className="ml-auto text-paragraph-xs text-text-sub-600">{c.heroUse}</p>
      </div>
      <ImageField
        name={c.hero}
        framed
        src={heroArt?.src}
        media={media}
        emptyText={c.none}
        emptyNote={c.heroNone}
        onPick={(item) => onChange(withHeroArt(heroArt, item))}
        onRemove={() => onChange(withoutHeroArt(heroArt))}
      />
      <p className="text-paragraph-xs text-text-sub-600">{c.heroHint}</p>
      {heroArt ? (
        <>
          <LocaleColumns complete={localeCompleteness([heroArt.alt])} />
          <LocalizedText
            label={FIELD_LABELS.alt}
            value={heroArt.alt}
            onChange={(alt) => onChange({ ...heroArt, alt })}
            hint={FIELD_HINTS.alt}
            limit={LIMITS.altText}
            multiline
            rows={2}
          />
        </>
      ) : null}
    </Card>
  );
}

/** "Kapak": the 4:3 cover of the project card and the 21:9 cover of the featured card. */
export function CoverTab({ cover, title, media, onChange, heroArt, onHeroArtChange, layout, theme, onThemeChange }: CoverTabProps) {
  const { lang } = usePanel();
  const c = PROJECTS[lang].editor.cover;
  const shared = { cover, title: title[lang] || title.en || title.tr, subtitle: cover.subtitle?.[lang] || cover.subtitle?.en, media, onChange };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-label-md text-text-strong-950">{c.title}</h2>
        <p className="text-paragraph-xs text-text-sub-600">{c.ratios}</p>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
        <CoverCard slot="src" name={c.standard} ratio="4:3" use={c.standardUse} {...shared} />
        <CoverCard slot="wideSrc" name={c.wide} ratio="21:9" use={c.wideUse} {...shared} />
      </div>
      {cover.src || cover.wideSrc ? (
        <>
          <Card className="flex flex-col gap-1 p-4">
            <Switch label={c.titled} checked={cover.titled === true} onChange={(checked) => onChange(setField(cover, "titled", checked ? true : undefined))} />
            <p className="pl-10.5 text-paragraph-xs text-text-sub-600">{c.titledHint}</p>
          </Card>
          <Card className="flex flex-col gap-4 p-4">
            <LocaleColumns complete={localeCompleteness([cover.alt])} />
            <LocalizedText
              label={{ tr: PROJECTS.tr.editor.cover.alt, en: PROJECTS.en.editor.cover.alt }}
              value={cover.alt ?? EMPTY_TEXT}
              onChange={(alt) => onChange(setTextField(cover, "alt", alt))}
              hint={{ tr: PROJECTS.tr.editor.cover.altHint, en: PROJECTS.en.editor.cover.altHint }}
              limit={LIMITS.altText}
              multiline
              rows={2}
            />
          </Card>
        </>
      ) : null}
      <HeroArtCard heroArt={heroArt} media={media} onChange={onHeroArtChange} />
      {layout === "bands" ? <ThemeCard theme={theme} fallback={fallbackTheme(cover)} onChange={onThemeChange} /> : null}
      <p className="flex items-start gap-1.5 text-paragraph-xs text-text-sub-600">
        <Icon icon={faCircleInfo} size={16} className="text-icon-soft-400" />
        <span>{c.info}</span>
      </p>
    </div>
  );
}
