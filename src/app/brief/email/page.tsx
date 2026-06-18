import {
  AppendixPanel,
  AudienceFrameSummary,
  PreviewActions,
  PreviewDocumentHeader,
  PreviewShell
} from "../preview-components";
import { buildPreviewHref, loadExportPreviewData } from "@/lib/epiintel";

type SearchParams = Promise<{
  editionId?: string | string[];
  frameId?: string | string[];
}>;

export default async function BriefEmailPreviewPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const editionId = readFirstParam(params.editionId);
  const frameId = readFirstParam(params.frameId);
  const preview = loadExportPreviewData({
    editionId,
    frameId
  });

  if (!preview.approvedEdition) {
    return (
      <PreviewShell
        eyebrow="Preview unavailable"
        subtitle="No approved edition fixture was available for the email surface."
        title="Email preview"
      >
        <div className="px-6 py-12 text-sm text-slate-600 sm:px-8">
          Add an approved brief fixture before using the email preview surface.
        </div>
      </PreviewShell>
    );
  }

  const printHref = buildPreviewHref(
    "print",
    preview.approvedEdition.id,
    preview.audienceFrame?.id
  );

  return (
    <PreviewShell
      actions={<PreviewActions backHref="/" printHref={printHref} />}
      eyebrow="Audience framing export"
      subtitle="Email-style preview for a selected audience frame, grounded in approved brief lines and traceable evidence."
      title="Email-ready briefing preview"
    >
      <div className="border-b border-slate-200 bg-[#f7f9f7] px-4 py-5 sm:px-8">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold uppercase tracking-[0.14em]">Drafted message</span>
              <span className="h-3 w-px bg-slate-300" aria-hidden="true" />
              <span className="break-words">{preview.audienceFrame?.audience ?? "Selected audience"}</span>
            </div>
            <h2 className="mt-2 text-xl font-semibold text-slate-950">
              Weekly outbreak brief: {preview.outbreak?.disease ?? "Approved brief"}
            </h2>
          </div>

          <dl className="grid gap-px bg-slate-200 text-sm sm:grid-cols-3">
            <div className="bg-white px-5 py-3">
              <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
                From
              </dt>
              <dd className="mt-1 text-slate-800">EpiIntel demo workspace</dd>
            </div>
            <div className="bg-white px-5 py-3">
              <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
                To
              </dt>
              <dd className="mt-1 break-words text-slate-800">
                {preview.audienceFrame?.audience ?? "Audience frame"}
              </dd>
            </div>
            <div className="bg-white px-5 py-3">
              <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Basis
              </dt>
              <dd className="mt-1 text-slate-800">
                Approved edition #{preview.approvedEdition.editionNumber}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <PreviewDocumentHeader
        audienceFrame={preview.audienceFrame}
        edition={preview.approvedEdition}
        outbreak={preview.outbreak}
        routeLabel="email"
      />

      {preview.audienceFrame ? (
        <AudienceFrameSummary
          audienceFrame={preview.audienceFrame}
          lineItems={preview.frameLineItems}
        />
      ) : (
        <div className="border-b border-slate-200 px-6 py-8 text-sm text-slate-600 sm:px-8">
          No audience frame was linked to this approved edition. The email preview
          can still show the brief header and appendix, but it will not include a
          tailored memo body.
        </div>
      )}

      <AppendixPanel
        entries={preview.frameAppendixEntries}
        title="Source appendix"
      />
    </PreviewShell>
  );
}

function readFirstParam(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}
