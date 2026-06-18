import { ExternalLink, Mail, Printer, ShieldCheck } from "lucide-react";
import type {
  AudienceFrame,
  BriefEdition,
  BriefLine,
  ConfidenceLevel,
  GeographyRef
} from "@/lib/epiintel";
import type {
  PreviewFootnoteEntry,
  PreviewLineItem
} from "@/lib/epiintel/export-preview";

export function PreviewShell({
  actions,
  children,
  eyebrow,
  subtitle,
  title
}: {
  actions?: React.ReactNode;
  children: React.ReactNode;
  eyebrow: string;
  subtitle: string;
  title: string;
}) {
  return (
    <main className="min-h-screen bg-[#e9ece6] px-3 py-4 text-slate-950 sm:px-6 sm:py-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="preview-toolbar mb-4 flex flex-col gap-3 rounded-lg border border-slate-300 bg-[#f8faf7] px-4 py-4 shadow-sm sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-slate-500">
              {eyebrow}
            </p>
            <h1 className="mt-1 text-2xl font-semibold leading-tight text-slate-950 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              {subtitle}
            </p>
          </div>
          {actions ? (
            <div className="flex flex-wrap gap-2 sm:justify-end">{actions}</div>
          ) : null}
        </div>

        <div className="preview-paper overflow-hidden rounded-lg border border-slate-300 bg-white shadow-[0_28px_80px_rgba(15,23,42,0.08)]">
          {children}
        </div>
      </div>
    </main>
  );
}

export function PreviewDocumentHeader({
  audienceFrame,
  edition,
  outbreak,
  routeLabel
}: {
  audienceFrame: AudienceFrame | null;
  edition: BriefEdition;
  outbreak: {
    disease: string;
    firstReported: string;
    geographies: GeographyRef[];
    strain?: string;
    summary: string;
  } | null;
  routeLabel: "email" | "print";
}) {
  return (
    <header className="border-b border-slate-200 px-4 py-5 sm:px-8 sm:py-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <PreviewBadge tone="neutral">
              {routeLabel === "print" ? "Print-ready brief" : "Email-style preview"}
            </PreviewBadge>
            <PreviewBadge tone="ok">Approved edition #{edition.editionNumber}</PreviewBadge>
            {audienceFrame ? (
              <PreviewBadge tone="neutral">{audienceFrame.audience}</PreviewBadge>
            ) : null}
          </div>

          <h2 className="mt-3 text-2xl font-semibold leading-tight text-slate-950">
            {outbreak?.disease} briefing
            {outbreak?.strain ? ` / ${outbreak.strain}` : ""}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            {outbreak?.summary ??
              "Approved outbreak briefing prepared for review and downstream framing."}
          </p>
        </div>

        <dl className="grid min-w-0 gap-2 text-sm text-slate-700 sm:grid-cols-2 lg:min-w-[320px]">
          <PreviewMeta label="Edition approved" value={formatPreviewDate(edition.approvedAt ?? edition.createdAt)} />
          <PreviewMeta
            label="First reported"
            value={outbreak ? formatPreviewDate(outbreak.firstReported) : "Unknown"}
          />
          <PreviewMeta
            label="Geography"
            value={outbreak ? formatGeography(outbreak.geographies[0]) : "Unknown"}
          />
          <PreviewMeta label="Route" value={routeLabel === "print" ? "Printable brief" : "Email memo"} />
        </dl>
      </div>
    </header>
  );
}

export function AudienceFrameSummary({
  audienceFrame,
  lineItems
}: {
  audienceFrame: AudienceFrame;
  lineItems: PreviewLineItem[];
}) {
  return (
    <section className="border-b border-slate-200 bg-[#f7faf8] px-4 py-5 sm:px-8 sm:py-6">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
        <div>
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-slate-600" />
            <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
              Audience frame
            </h3>
          </div>

          <p className="mt-3 text-lg font-semibold leading-7 text-slate-950">
            {audienceFrame.bottomLine}
          </p>

          <div className="mt-4 grid gap-2">
            {audienceFrame.talkingPoints.map((point, index) => (
              <div
                className="flex gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
                key={`${audienceFrame.id}-point-${point}`}
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700">
                  {index + 1}
                </span>
                <p className="text-sm leading-6 text-slate-800">{point}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-4">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-emerald-950">
              Ask
            </p>
            <p className="mt-1 text-sm leading-6 text-emerald-950">{audienceFrame.ask}</p>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
            <h4 className="text-sm font-semibold text-slate-950">Approved source lines</h4>
            <PreviewBadge tone="ok">{lineItems.length} linked</PreviewBadge>
          </div>
          <div className="divide-y divide-slate-100">
            {lineItems.map(({ footnotes, line }) => (
              <article className="px-4 py-3" id={`line-${line.id}`} key={line.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <PreviewBadge tone="neutral">{formatSectionKind(line.sectionKind)}</PreviewBadge>
                  <PreviewBadge tone={getConfidenceTone(line.confidence)}>
                    {formatConfidenceLabel(line.confidence)}
                  </PreviewBadge>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-900">
                  {line.text}
                  <FootnoteMarkers footnotes={footnotes} />
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function BriefSectionList({
  lineItems
}: {
  lineItems: PreviewLineItem[];
}) {
  const sections = new Map<string, PreviewLineItem[]>();

  for (const item of lineItems) {
    const section = sections.get(item.line.sectionKind) ?? [];
    section.push(item);
    sections.set(item.line.sectionKind, section);
  }

  return (
    <div className="grid gap-4 px-4 py-5 sm:px-8 sm:py-6">
      {Array.from(sections.entries()).map(([sectionKind, items]) => (
        <section className="overflow-hidden rounded-lg border border-slate-200" key={sectionKind}>
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
              {formatSectionKind(items[0]?.line.sectionKind ?? "know")}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map(({ footnotes, line }) => (
              <article className="px-4 py-4" id={`line-${line.id}`} key={line.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <PreviewBadge tone={getConfidenceTone(line.confidence)}>
                    {formatConfidenceLabel(line.confidence)}
                  </PreviewBadge>
                  <PreviewBadge tone={footnotes.length > 0 ? "ok" : "warning"}>
                    {footnotes.length} footnote{footnotes.length === 1 ? "" : "s"}
                  </PreviewBadge>
                </div>
                <p className="mt-2 text-sm leading-7 text-slate-900">
                  {line.text}
                  <FootnoteMarkers footnotes={footnotes} />
                </p>
                {line.uncertaintyNote ? (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-950">
                    Uncertainty: {line.uncertaintyNote}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function AppendixPanel({
  entries,
  title
}: {
  entries: PreviewFootnoteEntry[];
  title: string;
}) {
  return (
    <section className="border-t border-slate-200 px-4 py-5 sm:px-8 sm:py-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-emerald-700" />
        <h3 className="text-sm font-semibold uppercase tracking-[0.08em] text-slate-900">
          {title}
        </h3>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
        Every footnote resolves to a traced claim, its source sentence, and the
        public signal used in the demo.
      </p>

      <div className="mt-4 grid gap-3">
        {entries.map((entry) => (
          <article
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-4"
            id={`footnote-${entry.number}`}
            key={entry.number}
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <PreviewBadge tone="neutral">Fn. {entry.number}</PreviewBadge>
                  <PreviewBadge tone={getConfidenceTone(entry.claim.confidence)}>
                    {formatConfidenceLabel(entry.claim.confidence)}
                  </PreviewBadge>
                  <PreviewBadge tone="neutral">
                    Lines {entry.lineIds.join(", ")}
                  </PreviewBadge>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-900">
                  {entry.claim.sourceSentence}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="break-words">{entry.signal?.sourceName ?? "Unknown source"}</span>
                  <span>{formatPreviewDate(entry.claim.asOfDate)}</span>
                  <span className="break-words">{entry.signal ? formatGeography(entry.signal.geography) : "Unknown geography"}</span>
                </div>
              </div>

              {entry.signal ? (
                <a
                  aria-label={`Open source for ${entry.signal.sourceName}`}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                  href={entry.signal.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  Source
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function PreviewActions({
  backHref,
  printHref
}: {
  backHref?: string;
  printHref?: string;
}) {
  return (
    <>
      {backHref ? (
        <a
          className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          href={backHref}
        >
          Back to cockpit
        </a>
      ) : null}
      {printHref ? (
        <a
          className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-950 bg-slate-950 px-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
          href={printHref}
          target="_blank"
          rel="noreferrer"
        >
          <Printer className="h-4 w-4" />
          Open print view
        </a>
      ) : null}
    </>
  );
}

export function PrintRouteStyles() {
  return (
    <style>{`
      @media print {
        body {
          background: white !important;
        }

        .preview-toolbar {
          display: none !important;
        }

        .preview-paper {
          border: none !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          max-width: none !important;
        }

        a {
          color: inherit !important;
          text-decoration: none !important;
        }
      }
    `}</style>
  );
}

function FootnoteMarkers({
  footnotes
}: {
  footnotes: PreviewFootnoteEntry[];
}) {
  if (footnotes.length === 0) {
    return null;
  }

  return (
    <sup className="ml-1 align-super text-[0.7rem] font-semibold text-slate-500">
      {footnotes.map((footnote, index) => (
        <span key={`${footnote.number}-${index}`}>
          <a className="hover:text-slate-800" href={`#footnote-${footnote.number}`}>
            {footnote.number}
          </a>
          {index < footnotes.length - 1 ? ", " : ""}
        </span>
      ))}
    </sup>
  );
}

function PreviewBadge({
  children,
  tone
}: {
  children: React.ReactNode;
  tone: "neutral" | "ok" | "warning";
}) {
  const toneClasses = {
    neutral: "border-slate-300 bg-slate-100 text-slate-700",
    ok: "border-emerald-300 bg-emerald-50 text-emerald-900",
    warning: "border-amber-300 bg-amber-50 text-amber-950"
  };

  return (
    <span
      className={`inline-flex min-h-6 max-w-full items-center rounded-md border px-2 py-0.5 text-xs font-semibold break-words ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

function PreviewMeta({
  label,
  value
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm text-slate-800">{value}</dd>
    </div>
  );
}

function getConfidenceTone(confidence: ConfidenceLevel) {
  if (confidence === "high") {
    return "ok" as const;
  }

  return confidence === "medium" ? "warning" as const : "neutral" as const;
}

function formatConfidenceLabel(confidence: ConfidenceLevel) {
  const labels = {
    high: "High confidence",
    low: "Low confidence",
    medium: "Medium confidence"
  } satisfies Record<ConfidenceLevel, string>;

  return labels[confidence];
}

function formatSectionKind(kind: BriefLine["sectionKind"]) {
  const labels = {
    ai: "Where AI helps",
    changed: "What changed",
    decide: "Decisions needed",
    know: "What we know",
    unknown: "What we do not know"
  } satisfies Record<BriefLine["sectionKind"], string>;

  return labels[kind];
}

function formatGeography(geography: GeographyRef) {
  return [geography.locality, geography.admin2, geography.admin1, geography.country]
    .filter(Boolean)
    .join(", ");
}

function formatPreviewDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
    year: "numeric"
  }).format(new Date(value));
}
