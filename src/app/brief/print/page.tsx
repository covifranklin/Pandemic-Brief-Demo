import {
  AppendixPanel,
  AudienceFrameSummary,
  BriefSectionList,
  PreviewActions,
  PreviewDocumentHeader,
  PreviewShell,
  PrintRouteStyles
} from "../preview-components";
import { loadExportPreviewData } from "@/lib/epiintel";

type SearchParams = Promise<{
  editionId?: string | string[];
  frameId?: string | string[];
}>;

export default async function BriefPrintPreviewPage({
  searchParams
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const preview = loadExportPreviewData({
    editionId: readFirstParam(params.editionId),
    frameId: readFirstParam(params.frameId)
  });

  if (!preview.approvedEdition) {
    return (
      <PreviewShell
        eyebrow="Preview unavailable"
        subtitle="No approved edition fixture was available for the print surface."
        title="Print preview"
      >
        <div className="px-6 py-12 text-sm text-slate-600 sm:px-8">
          Add an approved brief fixture before using the print export surface.
        </div>
      </PreviewShell>
    );
  }

  return (
    <>
      <PrintRouteStyles />
      <PreviewShell
        actions={
          <PreviewActions
            backHref="/"
          />
        }
        eyebrow="Approved briefing export"
        subtitle="Printable artifact for the approved brief, with inline evidence footnotes and a full source appendix."
        title="Print-ready outbreak brief"
      >
        <PreviewDocumentHeader
          audienceFrame={preview.audienceFrame}
          edition={preview.approvedEdition}
          outbreak={preview.outbreak}
          routeLabel="print"
        />
        {preview.audienceFrame ? (
          <AudienceFrameSummary
            audienceFrame={preview.audienceFrame}
            lineItems={preview.frameLineItems}
          />
        ) : null}
        <BriefSectionList lineItems={preview.briefLineItems} />
        <AppendixPanel
          entries={preview.briefAppendixEntries}
          title="Evidence appendix"
        />
      </PreviewShell>
    </>
  );
}

function readFirstParam(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}
