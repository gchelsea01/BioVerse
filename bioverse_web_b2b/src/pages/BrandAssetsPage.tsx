import { useState, type MouseEvent } from 'react';
import { Check } from 'lucide-react';
import type { B2BPortalState } from '../types/b2b';
import {
  downloadExifManifest,
  downloadPojk51Report,
  downloadPrMediaRelease,
} from '../utils/downloads';

interface BrandAssetsPageProps {
  state: B2BPortalState;
  onNotify: (msg: string) => void;
}

export function BrandAssetsPage({ state, onNotify }: BrandAssetsPageProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [cleaningScheduled, setCleaningScheduled] = useState(false);

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 10, ry: x * 12 });
  }

  const plaqueSpecs = [
    { label: 'Material Grade', value: 'Marine Stainless 316L' },
    { label: 'Dimensions', value: '40 cm × 20 cm (4mm)' },
    { label: 'Subsea Location', value: 'Bangsring Zone B (6.2m)' },
    {
      label: 'Biofouling Status',
      value: 'Cleaned (15 Oct 2026)',
      verified: true,
    },
    { label: 'Next Maintenance', value: '15 Nov 2026' },
  ];

  const mediaKitCards = [
    {
      badge: '4K RAW JPG',
      title: 'Plaque Subsea 4K Photos',
      subtitle: 'Macro & diver wide-angle shots',
      cta: 'Download JPG (24 MB)',
      dark: false,
      image: state.photos[0]?.imageUrl,
      action: () => {
        downloadExifManifest(state);
        onNotify('Plaque Subsea 4K Photo archive downloaded');
      },
    },
    {
      badge: 'LINKEDIN / IG',
      title: 'Social Media Impact Cards',
      subtitle: 'Pre-designed ESG KPI story & post',
      cta: 'Download PNG Pack',
      dark: false,
      image: state.photos[1]?.imageUrl,
      action: () => {
        downloadPrMediaRelease(state);
        onNotify('Social Media Impact Cards pack downloaded');
      },
    },
    {
      badge: 'PR TEMPLATE',
      title: 'CSR Media Release Draft',
      subtitle: 'Bilingual press release with metrics',
      cta: 'Download DOCX',
      dark: false,
      image: state.photos[2]?.imageUrl,
      action: () => {
        downloadPrMediaRelease(state);
        onNotify('CSR Media Release Draft downloaded');
      },
    },
    {
      badge: 'LEGAL DEED',
      title: 'Official Marine Deed (Akta)',
      subtitle: 'Signed Pokmaswas & BioVerse deed',
      cta: 'Download Certified PDF',
      dark: true,
      image: state.photos[3]?.imageUrl,
      action: () => {
        downloadPojk51Report(
          state,
          `Official Marine Deed (Akta) — ${state.settings.legalName}`
        );
        onNotify('Official Marine Deed (Akta) downloaded');
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs xl:col-span-8">
          <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
            Underwater Plaque Visual Placement (3D Subsea Visualizer)
          </h2>

          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
            style={{ perspective: '1000px' }}
            className="relative mt-4 flex h-[320px] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#024D60] via-[#02364A] to-[#012838] p-6"
          >
            <svg
              viewBox="0 0 800 340"
              className="pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
            >
              <g stroke="#75E2E0" strokeOpacity="0.24" strokeWidth="6">
                <line x1="0" y1="170" x2="800" y2="170" />
                <line x1="165" y1="0" x2="290" y2="340" />
                <line x1="635" y1="0" x2="510" y2="340" />
              </g>
              <circle cx="740" cy="48" r="42" fill="#2CACAD" fillOpacity="0.18" />
              <circle cx="52" cy="295" r="32" fill="#2CACAD" fillOpacity="0.16" />
            </svg>

            <div
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
              className="plaque-metal relative w-full max-w-[500px] rounded-xl px-8 py-10 text-center transition-transform duration-150 ease-out"
            >
              <span className="absolute top-3.5 left-3.5 h-2.5 w-2.5 rounded-full bg-[#02364A] shadow-inner" />
              <span className="absolute top-3.5 right-3.5 h-2.5 w-2.5 rounded-full bg-[#02364A] shadow-inner" />
              <span className="absolute bottom-3.5 left-3.5 h-2.5 w-2.5 rounded-full bg-[#02364A] shadow-inner" />
              <span className="absolute right-3.5 bottom-3.5 h-2.5 w-2.5 rounded-full bg-[#02364A] shadow-inner" />

              <p className="text-[11px] font-bold tracking-[0.12em] text-[#024D60] uppercase">
                BioVerse Marine Sanctuary • Teluk Bangsring
              </p>
              <h3 className="mt-3 font-heading text-[22px] font-extrabold tracking-wide text-[#02364A] uppercase sm:text-[26px]">
                {state.settings.legalName}
              </h3>
              <p className="mt-2 text-[12px] font-bold tracking-[0.08em] text-[#2CACAD] uppercase">
                {state.settings.laserInscription}
              </p>
              <p className="mt-3 text-[11.5px] font-medium text-[#5C838C]">
                Laser-Engraved 316L Marine Stainless Steel • Deployed at 6.2m
                Depth
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-[#CBE8E3] bg-[#E3F7F3] p-5 shadow-xs xl:col-span-4">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              Plaque Specifications
            </h2>
            <p className="mt-0.5 text-[12px] text-[#35636E]">
              Physical durability &amp; diver maintenance log
            </p>

            <div className="mt-4 divide-y divide-[#E7F2F0] rounded-xl border border-[#DCECE9] bg-white px-4">
              {plaqueSpecs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between gap-2 py-3 text-[12.5px]"
                >
                  <span className="text-[#5C838C]">{spec.label}</span>
                  <span className="inline-flex items-center gap-1 text-right font-bold text-[#02364A]">
                    {spec.verified && (
                      <Check className="h-3.5 w-3.5 text-[#02364A]" />
                    )}
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setCleaningScheduled(true);
              onNotify(
                'Scheduled biofouling diver cleaning requested for Spider Frame #04'
              );
            }}
            className="mt-4 w-full cursor-pointer rounded-xl bg-[#02364A] px-4 py-3 text-[13px] font-bold text-white shadow-xs transition hover:bg-[#024D60]"
          >
            {cleaningScheduled
              ? '✓ Diver Cleaning Scheduled'
              : 'Request Scheduled Diver Cleaning'}
          </button>
        </section>
      </div>

      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
          Downloadable Public Relations &amp; CSR Media Kit
        </h2>
        <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
          Verified high-resolution promotional photography, social impact cards,
          and legal marine deeds
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {mediaKitCards.map((card) => (
            <article
              key={card.title}
              className="flex flex-col overflow-hidden rounded-xl border border-[#DCECE9] bg-[#F7FCFB] transition hover:border-[#2CACAD] hover:shadow-md"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#02364A]">
                <img
                  src={card.image}
                  alt={card.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#02364A]/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#75E2E0]" />
                  {card.badge}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="text-[14.5px] font-bold text-[#02364A]">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-[12px] text-[#5C838C]">
                    {card.subtitle}
                  </p>
                  <p className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#2CACAD]">
                    <Check className="h-3 w-3" />
                    Verified for Public ESG Disclosure
                  </p>
                </div>

                <button
                  type="button"
                  onClick={card.action}
                  className={`mt-4 w-full cursor-pointer rounded-xl px-4 py-2.5 text-[12.5px] font-bold text-white shadow-xs transition ${
                    card.dark
                      ? 'bg-[#02364A] hover:bg-[#024D60]'
                      : 'bg-[#2CACAD] hover:bg-[#239495]'
                  }`}
                >
                  {card.cta}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
