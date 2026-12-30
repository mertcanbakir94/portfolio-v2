import { faChartSimple, faCircleCheck, faLanguage, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { PageBody, PageHeader } from "@/components/panel/shell/page-header";
import { PanelLink } from "@/components/panel/shell/panel-context";
import { Alert, Badge, Card, CardHeader, EmptyState, Progress } from "@/components/panel/ui/display";
import { fill, type PanelLang } from "@/lib/cms/i18n";
import { TRANSLATIONS, type TranslationsStrings } from "@/lib/cms/i18n/translations";
import type { ReportArea, TranslationReport } from "@/lib/cms/translation-report";

const LINK_CLASS = "shrink-0 rounded-4 text-label-sm text-text-sub-600 underline underline-offset-2 transition-ui hover:text-text-strong-950";
const FULL = 100;

export interface TranslationsViewProps {
  report: TranslationReport;
  /** Panel language: the report's labels are already written in it. */
  lang: PanelLang;
}

function isComplete(area: ReportArea): boolean {
  return area.gaps.length === 0;
}

function areaTitle(area: ReportArea, s: TranslationsStrings): string {
  return area.kind === "project" ? fill(s.areas.project, { title: area.title }) : area.title;
}

/** One line per area: how much of it is filled in each language. */
function CoverageCard({ report, s }: { report: TranslationReport; s: TranslationsStrings }) {
  return (
    <Card>
      <CardHeader icon={faChartSimple} title={s.areas.title} />
      <p className="px-4 pt-4 text-paragraph-xs text-text-sub-600">{fill(s.summary.overall, report.percent)}</p>
      <ul className="flex flex-col gap-4 p-4">
        {report.areas.map((area) => {
          const complete = isComplete(area);
          const value = fill(s.areas.coverage, area.percent);
          const title = areaTitle(area, s);
          return (
            <li key={area.id} className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <PanelLink href={area.href} className="min-w-0 truncate rounded-4 text-label-sm text-text-strong-950 underline-offset-2 hover:underline">
                  {title}
                </PanelLink>
                <span className={complete ? "shrink-0 text-paragraph-xs text-text-sub-600" : "shrink-0 text-paragraph-xs text-warning-dark"}>
                  {value}
                  <span className="sr-only">: {complete ? s.areas.complete : fill(s.areas.missing, { count: area.gaps.length })}</span>
                </span>
              </div>
              <Progress value={Math.min(area.percent.tr, area.percent.en, FULL)} tone={complete ? "success" : "warning"} label={`${title}: ${value}`} />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** The empty fields of one area, each with the language that is missing and a link to fix it. */
function GapCard({ area, s }: { area: ReportArea; s: TranslationsStrings }) {
  const title = areaTitle(area, s);
  return (
    <Card>
      <CardHeader
        title={title}
        action={
          <span className="flex shrink-0 items-center gap-3">
            <Badge tone="warning">{fill(s.areas.missing, { count: area.gaps.length })}</Badge>
            <PanelLink href={area.href} aria-label={fill(s.areas.openLabel, { title })} className={LINK_CLASS}>
              {s.areas.open}
            </PanelLink>
          </span>
        }
      />
      <ul className="px-4 pb-2">
        {area.gaps.map((gap) => (
          <li key={`${gap.path}-${gap.missing}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-stroke-soft-200 py-3 last:border-b-0">
            <p className="min-w-0 flex-1 basis-56 text-paragraph-sm text-text-strong-950">{gap.label}</p>
            <Badge tone="warning">{fill(s.gap.missing, { lang: gap.missing.toUpperCase() })}</Badge>
            <PanelLink href={gap.href} aria-label={fill(s.gap.fixLabel, { label: gap.label })} className={LINK_CLASS}>
              {s.gap.fix}
            </PanelLink>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** "Çeviriler": what is empty in one language, grouped by where it is edited. */
export function TranslationsView({ report, lang }: TranslationsViewProps) {
  const s = TRANSLATIONS[lang];
  const incomplete = report.areas.filter((area) => !isComplete(area));
  const missingTotal = report.missing.en + report.missing.tr;

  return (
    <>
      <PageHeader icon={faLanguage} title={s.title} description={s.description} />
      <PageBody className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_352px]">
        <div className="flex min-w-0 flex-col gap-6">
          {missingTotal === 0 ? (
            <EmptyState icon={faCircleCheck} title={s.done.title} text={s.done.text} />
          ) : (
            <>
              <Alert tone="warning" icon={faTriangleExclamation}>
                <p className="text-label-sm">{fill(s.summary.missing, { count: missingTotal })}</p>
                <p className="mt-0.5 text-paragraph-xs">{fill(s.summary.perLanguage, report.missing)}</p>
              </Alert>
              {incomplete.map((area) => (
                <GapCard key={area.id} area={area} s={s} />
              ))}
            </>
          )}
        </div>
        <CoverageCard report={report} s={s} />
      </PageBody>
    </>
  );
}
