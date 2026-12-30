"use client";

import { useState, type ReactNode } from "react";
import {
  faChevronRight,
  faCircleCheck,
  faCircleInfo,
  faEyeSlash,
  faFolderOpen,
  faHouse,
  faImage,
  faLanguage,
  faRocket,
  faSquareCheck,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { faCircle, faClock } from "@fortawesome/free-regular-svg-icons";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { PanelLink, usePanel } from "@/components/panel/shell/panel-context";
import { AREA_ICONS, PendingDialog, useActivityText, usePublish } from "@/components/panel/shell/publish-panel";
import { Button, ButtonLink } from "@/components/panel/ui/button";
import { Alert, Card, CardHeader, CardScroll, IconTile, Progress, TextLink, type Tone } from "@/components/panel/ui/display";
import { Icon, type IconDefinition } from "@/components/panel/ui/icon";
import { formatDateTime, formatDay, formatRelative } from "@/lib/cms/format";
import { fill } from "@/lib/cms/i18n";
import { OVERVIEW } from "@/lib/cms/i18n/screens";
import type { Overview, ReadinessItem } from "@/lib/cms/services/overview";
import { QuickActions } from "./quick-actions";

export interface OverviewViewProps {
  overview: Overview;
  siteUrl: string;
  /** False until the public site reads the published release; the page says so. */
  siteReadsRelease: boolean;
  /** Server time, so relative dates match between server and browser. */
  nowIso: string;
  /** The visitors card; it arrives on its own, after the page. */
  traffic: ReactNode;
}

type OverviewStrings = (typeof OVERVIEW)["tr"];

const LEVEL_ICON: Record<ReadinessItem["level"], { icon: IconDefinition; className: string }> = {
  warning: { icon: faTriangleExclamation, className: "text-warning-base" },
  todo: { icon: faCircle, className: "text-icon-soft-400" },
  done: { icon: faCircleCheck, className: "text-success-base" },
};

/** The cards of a row share its height. */
const LIST_CARD = "flex min-w-0 flex-col one-screen:min-h-0";

interface ReadinessRow {
  title: string;
  text?: string;
  action?: { label: string; href: string };
}

function readinessRow(item: ReadinessItem, s: OverviewStrings, lang: "tr" | "en"): ReadinessRow {
  const r = s.readiness;
  switch (item.kind) {
    case "missingCovers":
      return { title: fill(r.missingCovers.title, { count: item.count }), text: r.missingCovers.text, action: { label: r.missingCovers.action, href: "/projects" } };
    case "projectTranslation":
      return {
        title: fill(r.projectTranslation.title, { title: item.title[lang] || item.title.en, count: item.missing.en + item.missing.tr }),
        text: fill(r.projectTranslation.text, item.missing),
        action: { label: r.projectTranslation.action, href: `/projects/${item.projectId}` },
      };
    case "homeTranslation":
      return {
        title: fill(r.homeTranslation.title, { count: item.missing.en + item.missing.tr }),
        text: fill(r.homeTranslation.text, item.missing),
        action: { label: r.homeTranslation.action, href: "/home" },
      };
    case "seoTooLong":
      return {
        title: fill(r.seoTooLong.title, { field: r.seoTooLong.fields[item.field], lang: item.locale.toUpperCase(), length: item.length }),
        text: fill(r.seoTooLong.text, { limit: item.limit }),
        action: { label: r.seoTooLong.action, href: "/settings?tab=seo" },
      };
    case "projectReady":
      return { title: fill(r.projectReady.title, { title: item.title[lang] || item.title.en }), text: formatDay(item.updatedAt, lang) };
  }
}

interface StatCardProps {
  icon: IconDefinition;
  tone: Tone;
  label: string;
  value: number;
  note: string;
  /** The page that lists what is counted; the whole card opens it. */
  href: string;
}

/** On phones a cell of the shared 2×2 card (number beside the icon, label under it); from sm on a card of its own. */
function StatCard({ icon, tone, label, value, note, href }: StatCardProps) {
  return (
    <section className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 bg-bg-white-0 p-4 transition-ui hover:bg-bg-weak-50 max-sm:grid-cols-[auto_minmax(0,1fr)_auto] max-sm:gap-x-2.5 max-sm:gap-y-1.5 max-sm:px-3.5 max-sm:py-3 sm:rounded-16 sm:border sm:border-stroke-soft-200 sm:shadow-regular-xs one-screen:py-3">
      <IconTile icon={icon} tone={tone} className="max-sm:size-8 max-sm:rounded-8 sm:row-span-2" />
      <h3 className="truncate text-paragraph-sm text-text-sub-600 max-sm:col-span-full max-sm:row-start-2 max-sm:text-paragraph-xs">
        <PanelLink
          href={href}
          className="after:absolute after:inset-0 after:rounded-8 focus-visible:shadow-none focus-visible:after:ring-2 focus-visible:after:ring-primary-base focus-visible:after:ring-inset sm:after:rounded-16"
        >
          {label}
        </PanelLink>
      </h3>
      <div className="flex min-w-0 items-baseline gap-2">
        <p className="text-title-h6 text-text-strong-950 tabular-nums">{value}</p>
        <p className="truncate text-paragraph-xs text-text-sub-600 max-sm:sr-only" title={note}>
          {note}
        </p>
      </div>
      <Icon icon={faChevronRight} size={12} className="text-icon-soft-400 sm:hidden" />
    </section>
  );
}

export function OverviewView({ overview, siteUrl, siteReadsRelease, nowIso, traffic }: OverviewViewProps) {
  const { t, lang } = usePanel();
  const s = OVERVIEW[lang];
  const { pending, publish: publishNow } = usePublish();
  const [isPendingOpen, setIsPendingOpen] = useState(false);
  const activityText = useActivityText();
  const { publish } = overview;
  const now = new Date(nowIso);

  const banner =
    publish.pendingChanges > 0
      ? publish.lastPublishedAt
        ? fill(s.pendingBanner, { count: publish.pendingChanges, date: formatDateTime(publish.lastPublishedAt, lang) })
        : fill(s.pendingNever, { count: publish.pendingChanges })
      : publish.lastPublishedAt
        ? fill(s.upToDate, { date: formatDateTime(publish.lastPublishedAt, lang) })
        : s.nothingYet;

  const archivedNames = overview.archivedTitles.map((title) => title[lang] || title.en).join(", ");
  const missingTotal = overview.missingTranslations.en + overview.missingTranslations.tr;

  return (
    <div className="one-screen:flex one-screen:h-dvh one-screen:flex-col">
      <PageHeader
        icon={faHouse}
        title={s.title}
        description={s.description}
        actions={
          <>
            <ButtonLink href={siteUrl} className="max-sm:flex-auto" external externalNote={t.chrome.opensInNewTab}>
              {t.actions.viewOnSite}
            </ButtonLink>
            <Button
              variant="primary"
              className="max-sm:flex-auto"
              icon={faRocket}
              loading={pending}
              disabled={publish.pendingChanges === 0}
              onClick={() => publishNow()}
            >
              {s.publish}
            </Button>
          </>
        }
      />
      <PageBody className="flex flex-col gap-6 pb-26 max-sm:gap-4 max-sm:pt-4 one-screen:min-h-0 one-screen:flex-1 one-screen:gap-4 one-screen:py-4 one-screen-tall:gap-6 one-screen-tall:py-6">
        {/* From lg on, the publish card of the sidebar says the same and is always in view. */}
        <Alert
          className={siteReadsRelease ? "lg:hidden" : undefined}
          tone="information"
          icon={faCircleInfo}
          action={
            publish.pendingChanges > 0 ? (
              <button type="button" onClick={() => setIsPendingOpen(true)} className="rounded-4 text-label-sm underline underline-offset-2">
                {s.seeChanges}
              </button>
            ) : null
          }
        >
          <p>{banner}</p>
          {siteReadsRelease ? null : <p className="mt-0.5 text-paragraph-xs">{s.notWired}</p>}
        </Alert>
        <PendingDialog open={isPendingOpen} onClose={() => setIsPendingOpen(false)} state={publish} />

        {/* On phones one card: the 1px gaps let its background through as the lines between the cells. */}
        <div className="grid grid-cols-2 gap-6 max-sm:gap-px max-sm:overflow-hidden max-sm:rounded-16 max-sm:border max-sm:border-stroke-soft-200 max-sm:bg-bg-soft-200 max-sm:shadow-regular-xs xl:grid-cols-4 one-screen:gap-4 one-screen-tall:gap-6">
          <StatCard
            href="/projects?status=published"
            icon={faFolderOpen}
            tone="faded"
            label={s.stats.publishedProjects}
            value={overview.publishedCount}
            note={fill(s.stats.publishedNote, { count: overview.publishedCount })}
          />
          <StatCard
            href="/projects?status=archived"
            icon={faEyeSlash}
            tone="faded"
            label={s.stats.archivedProjects}
            value={overview.archivedCount}
            note={overview.archivedCount > 0 ? fill(s.stats.archivedNote, { names: archivedNames }) : s.stats.archivedNone}
          />
          <StatCard
            href="/translations"
            icon={faLanguage}
            tone={missingTotal > 0 ? "warning" : "success"}
            label={s.stats.missingTranslations}
            value={missingTotal}
            note={missingTotal > 0 ? fill(s.stats.missingNote, overview.missingTranslations) : s.stats.missingNone}
          />
          <StatCard
            href="/projects?status=published"
            icon={faImage}
            tone={overview.projectsWithoutCover > 0 ? "error" : "success"}
            label={s.stats.missingImages}
            value={overview.projectsWithoutCover}
            note={overview.projectsWithoutCover > 0 ? s.stats.missingImagesNote : s.stats.missingImagesNone}
          />
        </div>

        {/* Rows stop growing at a readable height; what a big window has left stays empty below them. */}
        <div className="grid grid-cols-1 gap-6 max-sm:gap-4 md:grid-cols-2 xl:grid-cols-3 one-screen:min-h-0 one-screen:flex-1 one-screen:grid-rows-[minmax(17rem,20rem)_minmax(13rem,22.5rem)] one-screen:gap-4 one-screen-tall:gap-6">
          <div className="col-span-full min-w-0 one-screen:flex one-screen:min-h-0 one-screen:flex-col one-screen-wide:col-span-2">{traffic}</div>

          <Card className={LIST_CARD}>
            <CardHeader icon={faSquareCheck} title={s.readiness.title} />
            <CardScroll label={s.readiness.title}>
              {overview.readiness.length === 0 ? (
                <p className="p-4 text-paragraph-sm text-text-sub-600">{s.readiness.empty}</p>
              ) : (
                <ul className="px-4 pb-2">
                  {overview.readiness.map((item, index) => {
                    const row = readinessRow(item, s, lang);
                    const level = LEVEL_ICON[item.level];
                    return (
                      <li key={`${item.kind}-${index}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-stroke-soft-200 py-3 last:border-b-0">
                        <Icon icon={level.icon} className={level.className} title={s.readiness.levels[item.level]} />
                        <div className="min-w-0 flex-1 basis-56">
                          <p className="text-label-sm text-text-strong-950">{row.title}</p>
                          {row.text ? <p className="text-paragraph-xs text-text-sub-600">{row.text}</p> : null}
                        </div>
                        {row.action ? <TextLink href={row.action.href}>{row.action.label}</TextLink> : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardScroll>
          </Card>

          <Card className={`${LIST_CARD} one-screen-wide:col-span-2`}>
            <CardHeader icon={faClock} title={s.recent.title} id="recent-changes" />
            {overview.recent.length === 0 ? (
              <p className="p-4 text-paragraph-sm text-text-sub-600">{s.recent.empty}</p>
            ) : (
              // On one screen the rows that do not fit wrap into a second column, outside the card.
              <ul className="mx-4 my-2 one-screen:flex one-screen:min-h-0 one-screen:flex-1 one-screen:flex-col one-screen:flex-wrap one-screen:overflow-hidden">
                {overview.recent.map((doc) => (
                  <li key={doc.id} className="flex items-center gap-3 py-2 one-screen:w-full one-screen:py-1">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-bg-weak-50 text-icon-sub-600">
                      <Icon icon={AREA_ICONS[doc.data.area]} size={16} />
                    </span>
                    <p className="min-w-0 flex-1 truncate text-paragraph-sm text-text-strong-950">{activityText(doc.data)}</p>
                    <time dateTime={doc.data.at} className="shrink-0 text-paragraph-xs text-text-sub-600">
                      {formatRelative(doc.data.at, lang, now)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className={`${LIST_CARD} md:max-xl:col-span-2`}>
            <CardHeader icon={faLanguage} title={s.coverage.title} action={<TextLink href="/translations">{t.actions.seeAll}</TextLink>} />
            <CardScroll label={s.coverage.title}>
              {/* The right gutter keeps the values clear of the quick actions button. */}
              <ul className="flex flex-col gap-4 p-4 one-screen:min-h-full one-screen:justify-between one-screen:gap-2 one-screen:py-3 one-screen:pr-12 one-screen-tall:pr-4">
                {overview.coverage.map((entry) => {
                  const complete = entry.percent.tr === 100 && entry.percent.en === 100;
                  const value = fill(s.coverage.value, entry.percent);
                  return (
                    <li key={entry.area} className="flex flex-col gap-2 one-screen:gap-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-label-sm text-text-strong-950">{s.coverage.areas[entry.area]}</span>
                        <span className={complete ? "text-paragraph-xs text-text-sub-600" : "text-paragraph-xs text-warning-dark"}>{value}</span>
                      </div>
                      <Progress value={Math.min(entry.percent.tr, entry.percent.en)} tone={complete ? "success" : "warning"} label={`${s.coverage.areas[entry.area]}: ${value}`} />
                    </li>
                  );
                })}
              </ul>
            </CardScroll>
          </Card>
        </div>
      </PageBody>
      <QuickActions />
    </div>
  );
}
