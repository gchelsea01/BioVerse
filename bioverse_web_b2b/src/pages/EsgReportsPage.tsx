import { Check } from 'lucide-react';
import type { B2BPortalState } from '../types/b2b';
import {
  downloadBiodiversityCsv,
  downloadExifManifest,
  downloadPojk51Report,
} from '../utils/downloads';

interface EsgReportsPageProps {
  state: B2BPortalState;
  onNotify: (msg: string) => void;
}

export function EsgReportsPage({ state, onNotify }: EsgReportsPageProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-[#CBE8E3] bg-[#E3F7F3] p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
              POJK 51/2017 Audit Readiness
            </p>
            <span className="rounded-full border border-[#96D5CE] bg-white px-3 py-0.5 text-[11px] font-bold text-[#024D60]">
              Ready for Filing
            </span>
          </div>
          <p className="mt-3 font-heading text-[30px] leading-none font-extrabold text-[#02364A]">
            {state.auditReadiness.toFixed(1)}%
          </p>
          <p className="mt-3 text-[12px] font-medium text-[#35636E]">
            All mandatory environmental disclosures completed
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-[0.06em] text-[#35636E] uppercase">
              GRI 304 Biodiversity Compliance
            </p>
            <span className="rounded-full border border-[#96D5CE] bg-[#E3F7F3] px-3 py-0.5 text-[11px] font-bold text-[#024D60]">
              100% Verified
            </span>
          </div>
          <p className="mt-3 font-heading text-[30px] leading-none font-extrabold text-[#02364A]">
            5 / 5 Criteria Met
          </p>
          <p className="mt-3 text-[12px] font-medium text-[#5C838C]">
            Marine species tracking &amp; habitat baseline established
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-[0.06em] text-[#35636E] uppercase">
              Independent Assurance Status
            </p>
            <span className="rounded-full border border-[#96D5CE] bg-[#E3F7F3] px-3 py-0.5 text-[11px] font-bold text-[#024D60]">
              PwC Assured
            </span>
          </div>
          <p className="mt-3 font-heading text-[30px] leading-none font-extrabold text-[#02364A]">
            Grade A Certified
          </p>
          <p className="mt-3 text-[12px] font-medium text-[#5C838C]">
            Ready for external financial auditor sign-off
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
          Audit-Ready Download Center
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
          Pre-formatted sustainability disclosures and raw marine telemetry
          packages for regulatory submission
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col justify-between rounded-xl border border-[#CBE8E3] bg-[#E6F8F4] p-5">
            <div>
              <span className="inline-block rounded-md bg-[#02364A] px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                PDF Report
              </span>
              <h3 className="mt-3 font-heading text-[15px] font-bold text-[#02364A]">
                Annual Sustainability Report Chapter (POJK 51)
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A727B]">
                Pre-formatted executive summary, SROI calculation, and
                biodiversity indicator disclosures.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                downloadPojk51Report(state);
                onNotify('Annual Sustainability Report Chapter (POJK 51) downloaded');
              }}
              className="mt-5 w-full cursor-pointer rounded-xl bg-[#02364A] px-4 py-3 text-[13px] font-bold text-white shadow-xs transition hover:bg-[#024D60]"
            >
              Download PDF (14.2 MB)
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#DCECE9] bg-[#F7FCFB] p-5">
            <div>
              <span className="inline-block rounded-md bg-[#02364A] px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                CSV / Excel
              </span>
              <h3 className="mt-3 font-heading text-[15px] font-bold text-[#02364A]">
                Marine Biodiversity Raw Dataset (CSV/Excel)
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A727B]">
                Benthic cover surveys, fish biomass transect logs, and survival
                rate tracking records.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                downloadBiodiversityCsv(state);
                onNotify('Marine Biodiversity Raw Dataset (CSV) downloaded');
              }}
              className="mt-5 w-full cursor-pointer rounded-xl bg-[#2CACAD] px-4 py-3 text-[13px] font-bold text-white shadow-xs transition hover:bg-[#239495]"
            >
              Download CSV Dataset (1.8 MB)
            </button>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-[#DCECE9] bg-[#F7FCFB] p-5">
            <div>
              <span className="inline-block rounded-md bg-[#02364A] px-2.5 py-1 text-[10px] font-bold tracking-wider text-white uppercase">
                ZIP Archive
              </span>
              <h3 className="mt-3 font-heading text-[15px] font-bold text-[#02364A]">
                Visual Audit Annex &amp; GPS Certificate (ZIP)
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[#4A727B]">
                48 high-resolution 4K photos with embedded GPS EXIF tags and
                Pokmaswas diver certificates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                downloadExifManifest(state);
                onNotify('Visual Audit Annex & GPS EXIF manifest downloaded');
              }}
              className="mt-5 w-full cursor-pointer rounded-xl bg-[#2CACAD] px-4 py-3 text-[13px] font-bold text-white shadow-xs transition hover:bg-[#239495]"
            >
              Download Visual Archive (84 MB)
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
          Historical Report Submissions &amp; Filings
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
          Official audit trail &amp; regulatory submissions archive for OJK POJK
          51 and GRI 304
        </p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCECE9]">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="bg-[#E3F7F3] text-[11px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                <th className="px-5 py-3.5">Report Document Title</th>
                <th className="px-4 py-3.5">Reporting Period</th>
                <th className="px-4 py-3.5">Generated Date</th>
                <th className="px-4 py-3.5">Auditor Status</th>
                <th className="px-5 py-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7F2F0] text-[13.5px]">
              {state.reports.map((report) => (
                <tr key={report.id} className="transition hover:bg-[#F7FCFB]">
                  <td className="px-5 py-4 font-bold text-[#02364A]">
                    {report.title}
                  </td>
                  <td className="px-4 py-4 text-[#5C838C]">{report.period}</td>
                  <td className="px-4 py-4 text-[#5C838C]">
                    {report.generatedDate}
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#96D5CE] bg-[#E3F7F3] px-3 py-1 text-[11.5px] font-bold text-[#024D60]">
                      <Check className="h-3.5 w-3.5 text-[#024D60]" />
                      {report.auditorStatus}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => {
                        if (report.pdfUrl) {
                          window.open(report.pdfUrl, '_blank', 'noopener');
                        } else {
                          downloadPojk51Report(state, report.title);
                        }
                        onNotify(`Downloaded ${report.title}`);
                      }}
                      className="cursor-pointer text-[13px] font-bold text-[#2CACAD] transition hover:text-[#024D60]"
                    >
                      Download PDF →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
