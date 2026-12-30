"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { createProjectAction } from "@/app/panel/(app)/projects/actions";
import { usePanel } from "@/components/panel/shell/panel-context";
import { Button } from "@/components/panel/ui/button";
import { ComboboxField } from "@/components/panel/ui/combobox";
import { TextField } from "@/components/panel/ui/form";
import { Dialog } from "@/components/panel/ui/overlay";
import { useRunAction } from "@/components/panel/ui/toast";
import { fill } from "@/lib/cms/i18n";
import { PROJECTS, projectFieldMessage } from "@/lib/cms/i18n/projects";
import { slugFromTitle, validateDraft, type FieldErrors } from "@/lib/cms/projects-editor";
import { industryChoices } from "./industry-options";
import type { IndustryOption } from "./types";

const SLUG_PLACEHOLDER = "yeni-proje";

interface Draft {
  titleTr: string;
  titleEn: string;
  /** Typed by hand; null while the slug still follows the title. */
  slug: string | null;
  industry: string;
  company: string;
}

export interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
  industries: IndustryOption[];
}

/** "Proje ekle": the few fields a project needs to exist. On success the editor opens for the rest. */
export function NewProjectDialog({ open, onClose, industries }: NewProjectDialogProps) {
  const { t, lang, href } = usePanel();
  const s = PROJECTS[lang];
  const router = useRouter();
  const formId = useId();
  const { pending, run } = useRunAction();
  const emptyDraft = (): Draft => ({ titleTr: "", titleEn: "", slug: null, industry: industries[0]?.id ?? "", company: "" });
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [errors, setErrors] = useState<FieldErrors>({});

  const slug = draft.slug ?? slugFromTitle(draft.titleEn || draft.titleTr);
  const errorAt = (path: string): string | undefined => projectFieldMessage(t, s, errors[path]);

  const close = (): void => {
    setDraft(emptyDraft());
    setErrors({});
    onClose();
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const input = { title: { tr: draft.titleTr, en: draft.titleEn }, slug, industry: draft.industry, company: draft.company };
    const problems = validateDraft(input);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;
    run(() => createProjectAction(input), {
      success: s.create.created,
      refresh: false,
      onSuccess: ({ id }) => router.push(href(`/projects/${id}`)),
      onFailure: (failure) => setErrors(failure.fieldErrors ?? {}),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title={s.create.title}
      description={s.create.description}
      closeLabel={t.actions.close}
      footer={
        <>
          <Button size="sm" onClick={close}>
            {t.actions.cancel}
          </Button>
          <Button size="sm" variant="primary" type="submit" form={formId} loading={pending}>
            {s.create.submit}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            label={s.create.titleTr}
            value={draft.titleTr}
            onChange={(titleTr) => setDraft({ ...draft, titleTr })}
            error={errorAt("title.tr")}
            lang="tr"
            required
            autoFocus
          />
          <TextField label={s.create.titleEn} value={draft.titleEn} onChange={(titleEn) => setDraft({ ...draft, titleEn })} error={errorAt("title.en")} lang="en" required />
        </div>
        <TextField
          label={s.create.slug}
          value={slug}
          onChange={(value) => setDraft({ ...draft, slug: value })}
          error={errorAt("slug")}
          hint={fill(s.create.slugHint, { slug: slug || SLUG_PLACEHOLDER })}
          placeholder={SLUG_PLACEHOLDER}
          spellCheck={false}
          autoCapitalize="none"
          autoComplete="off"
          required
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <ComboboxField
            label={s.create.industry}
            value={draft.industry}
            onChange={(industry) => setDraft({ ...draft, industry })}
            options={industryChoices(industries, lang)}
            searchPlaceholder={t.picker.search}
            clearLabel={t.picker.clear}
            emptyText={t.picker.empty}
            error={errorAt("industry")}
          />
          <TextField label={s.create.company} value={draft.company} onChange={(company) => setDraft({ ...draft, company })} error={errorAt("company")} autoComplete="organization" />
        </div>
      </form>
    </Dialog>
  );
}
