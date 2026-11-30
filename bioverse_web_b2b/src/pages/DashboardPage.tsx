import { Check } from 'lucide-react';
import type { B2BPageId, B2BPortalState } from '../types/b2b';
import {
  downloadPojk51Report,
  downloadPrMediaRelease,
} from '../utils/downloads';

interface DashboardPageProps {
  state: B2BPortalState;
  onNavigate: (page: B2BPageId) => void;
  onNotify: (msg: string) => void;
}

export function DashboardPage({
  state,
  onNavigate,
  onNotify,
}: DashboardPageProps) {
  const goalPct = Math.round((state.fragmentsPlanted / state.annualGoal) * 100);
  const variancePct = goalPct - 100;
  const feedPhotos = state.photos.filter((p) => p.monthTag !== 'Day 0');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-[#CBE8E3] bg-[#E3F7F3] p-5 shadow-xs">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
            Total Coral Fragments Planted
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="font-heading text-[32px] leading-none font-extrabold tracking-tight text-[#02364A]">
              {state.fragmentsPlanted.toLocaleString()}
            </span>
            <span className="rounded-full border border-[#96D5CE] bg-white px-3 py-1 text-[11px] font-bold text-[#024D60]">
              {variancePct >= 0 ? `+${variancePct}%` : `${variancePct}%`} vs
              Target
            </span>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#C7EAE4]">
            <div
              className="h-full rounded-full bg-[#02364A]"
              style={{ width: `${Math.min(100, (goalPct / 140) * 100)}%` }}
            />
          </div>
          <p className="mt-3 text-[12px] font-medium text-[#35636E]">
            Annual CSR Goal: {state.annualGoal.toLocaleString()} Fragments (
            {goalPct}%)
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#35636E] uppercase">
            Baseline Survival Rate
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="font-heading text-[32px] leading-none font-extrabold tracking-tight text-[#02364A]">
              {state.survivalRate.toFixed(2)}%
            </span>
            <span className="rounded-full border border-[#96D5CE] bg-[#E3F7F3] px-3 py-1 text-[11px] font-bold text-[#024D60]">
              +17.5% Over Benchmark
            </span>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#E3F2F0]">
            <div
              className="h-full rounded-full bg-[#2CACAD]"
              style={{ width: `${Math.min(100, state.survivalRate)}%` }}
            />
          </div>
          <p className="mt-3 text-[12px] font-medium text-[#5C838C]">
            OJK / GRI 304 Benchmark: &gt; 66.67%
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
          <p className="text-[11px] font-bold tracking-[0.06em] text-[#35636E] uppercase">
            Social Return on Investment (SROI)
          </p>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="font-heading text-[32px] leading-none font-extrabold tracking-tight text-[#02364A]">
              {state.sroiRatio}
            </span>
            <span className="rounded-full border border-[#96D5CE] bg-[#E3F7F3] px-3 py-1 text-[11px] font-bold text-[#024D60]">
              Verified Socio-Impact
            </span>
          </div>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#E3F2F0]">
            <div className="h-full w-[86%] rounded-full bg-[#2CACAD]" />
          </div>
          <p className="mt-3 text-[12px] font-medium text-[#5C838C]">
            Target Benchmark: &gt; 1 : 3.56 Coastal Economy
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
                Visual Transparency Feed
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
                GPS-tagged, time-stamped 4K underwater progress monitoring
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('visual-proof')}
              className="cursor-pointer rounded-xl border border-[#96D5CE] bg-[#E3F7F3] px-4 py-1.5 text-[12px] font-bold text-[#024D60] transition hover:bg-[#D4F0EB]"
            >
              Live Camera #02
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {feedPhotos.map((photo) => (
              <div
                key={photo.id}
                onClick={() => onNavigate('visual-proof')}
                className="group cursor-pointer overflow-hidden rounded-xl border border-[#DCECE9] bg-[#F7FCFB] transition hover:border-[#2CACAD] hover:shadow-md"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#02364A]">
                  <img
                    src={photo.imageUrl}
                    alt={photo.stageLabel}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#02364A]/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#75E2E0]" />
                    4K EXIF
                  </span>
                </div>
                <div className="p-3.5">
                  <h3 className="text-[13.5px] font-bold text-[#02364A]">
                    {photo.stageLabel}
                  </h3>
                  <p className="mt-1 text-[11.5px] text-[#4C737C]">
                    {photo.subtitle}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#5C838C]">
                    GPS: {photo.gps}
                  </p>
                  <div className="mt-3">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#A8DAD4] bg-[#E3F7F3] px-2.5 py-1 text-[10.5px] font-bold text-[#024D60]">
                      <Check className="h-3 w-3 text-[#2CACAD]" />
                      Verified Subsea
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-[#CBE8E3] bg-[#E3F7F3] p-5 shadow-xs xl:col-span-4">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              Brand Sponsorship Asset
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#35636E]">
              Custom underwater logo frame on seabed
            </p>

            <div
              onClick={() => onNavigate('brand-assets')}
              className="relative mt-4 cursor-pointer overflow-hidden rounded-xl bg-gradient-to-br from-[#024D60] via-[#02364A] to-[#012838] p-5 transition hover:brightness-105"
            >
              <div className="pointer-events-none absolute -top-4 -right-4 h-16 w-16 rounded-full bg-[#2CACAD]/15" />
              <div className="pointer-events-none absolute -bottom-3 -left-3 h-12 w-12 rounded-full bg-[#75E2E0]/10" />
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#75E2E0]/20" />

              <div className="plaque-metal relative mx-auto rounded-lg px-4 py-6 text-center">
                <span className="absolute top-2 left-2 h-1.5 w-1.5 rounded-full bg-[#02364A]/60" />
                <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#02364A]/60" />
                <span className="absolute bottom-2 left-2 h-1.5 w-1.5 rounded-full bg-[#02364A]/60" />
                <span className="absolute right-2 bottom-2 h-1.5 w-1.5 rounded-full bg-[#02364A]/60" />

                <p className="font-heading text-[13px] font-extrabold tracking-wide text-[#02364A] uppercase">
                  {state.settings.legalName}
                </p>
                <p className="mt-1 text-[9.5px] font-bold tracking-[0.08em] text-[#024D60] uppercase">
                  MARINE RESTORATION SPONSOR • #04
                </p>
              </div>
            </div>

            <p className="mt-3 text-[12px] font-semibold text-[#024D60]">
              Spider Frame #04 • Depth: 6.2m • Bangsring Zone
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              downloadPrMediaRelease(state);
              onNotify('PR Media Kit package downloaded');
            }}
            className="mt-4 w-full cursor-pointer rounded-xl bg-[#2CACAD] px-4 py-3 text-[13px] font-bold text-white shadow-xs transition hover:bg-[#239495]"
          >
            Download PR Media Kit
          </button>
        </section>
      </div>

      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              OJK-Ready Reporting: Live Marine Biodiversity Metrics
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
              Compliant with POJK No. 51/POJK.03/2017 &amp; GRI 304 Biodiversity
              Standards
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              downloadPojk51Report(state);
              onNotify('POJK 51 Audit-Ready Report downloaded');
            }}
            className="cursor-pointer rounded-xl bg-[#02364A] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-xs transition hover:bg-[#024D60]"
          >
            Download Audit-Ready Report
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#DCECE9]">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="bg-[#E3F7F3] text-[11px] font-bold tracking-[0.06em] text-[#024D60] uppercase">
                <th className="px-5 py-3.5">Biodiversity Indicator</th>
                <th className="px-4 py-3.5">Baseline</th>
                <th className="px-4 py-3.5">Current Q3</th>
                <th className="px-4 py-3.5">Target</th>
                <th className="px-4 py-3.5">Variance</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7F2F0] text-[13.5px]">
              {state.biodiversityMetrics.map((metric) => (
                <tr key={metric.id} className="transition hover:bg-[#F7FCFB]">
                  <td className="px-5 py-4 font-bold text-[#02364A]">
                    {metric.indicator}
                  </td>
                  <td className="px-4 py-4 text-[#5C838C]">{metric.baseline}</td>
                  <td className="px-4 py-4 font-bold text-[#02364A]">
                    {metric.currentQ3}
                  </td>
                  <td className="px-4 py-4 text-[#5C838C]">{metric.target}</td>
                  <td className="px-4 py-4 font-bold text-[#2CACAD]">
                    {metric.variance}
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[#96D5CE] bg-[#E3F7F3] px-3 py-1 text-[11.5px] font-bold text-[#024D60]">
                      <Check className="h-3.5 w-3.5 text-[#024D60]" />
                      {metric.status}
                    </span>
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
