import { useState } from 'react';
import { Check, MapPin, ShieldCheck, X } from 'lucide-react';
import type {
  B2BPortalState,
  SpiderFramePin,
  SubseaPhotoEvidence,
} from '../types/b2b';

interface VisualProofPageProps {
  state: B2BPortalState;
  onNotify: (msg: string) => void;
}

type MonthFilter = 'All Months' | 'Month 1' | 'Month 3' | 'Month 6';

export function VisualProofPage({ state, onNotify }: VisualProofPageProps) {
  const [selectedFrame, setSelectedFrame] = useState<SpiderFramePin>(
    state.spiderFrames[0]
  );
  const [monthFilter, setMonthFilter] = useState<MonthFilter>('All Months');
  const [activeExifPhoto, setActiveExifPhoto] =
    useState<SubseaPhotoEvidence | null>(null);
  const [diverRequested, setDiverRequested] = useState(false);

  const filteredPhotos =
    monthFilter === 'All Months'
      ? state.photos
      : state.photos.filter((p) => p.monthTag === monthFilter);

  const telemetryRows = [
    { label: 'Water Temperature', value: '27.4 °C (Optimal)' },
    { label: 'Salinity Level', value: '34.2 PSU' },
    { label: 'Underwater Visibility', value: '12.5 Meters' },
    { label: 'Camera Station', value: 'Akaso Brave 4K #02' },
    { label: 'Certified Diver PIC', value: 'Pak Sugeng (Pokmaswas)' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              Subsea Deployment Map (GPS Coordinates)
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#96D5CE] bg-[#E3F7F3] px-3.5 py-1 text-[11.5px] font-bold text-[#024D60]">
              <span className="h-2 w-2 rounded-full bg-[#2CACAD]" />
              14 Active Frames
            </span>
          </div>

          <div className="relative h-[320px] w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#024D60] via-[#045368] to-[#02364A]">
            <svg
              viewBox="0 0 800 360"
              className="h-full w-full"
              preserveAspectRatio="xMidYMid slice"
            >
              <g stroke="#75E2E0" strokeOpacity="0.1" strokeWidth="1">
                <line x1="200" y1="0" x2="200" y2="360" />
                <line x1="400" y1="0" x2="400" y2="360" />
                <line x1="600" y1="0" x2="600" y2="360" />
                <line x1="0" y1="120" x2="800" y2="120" />
                <line x1="0" y1="240" x2="800" y2="240" />
              </g>
              <path
                d="M 0 0 L 170 0 C 145 75 95 120 0 155 Z"
                fill="#07513D"
                stroke="#2CACAD"
                strokeWidth="2"
              />
              <ellipse
                cx="420"
                cy="185"
                rx="320"
                ry="145"
                fill="none"
                stroke="#75E2E0"
                strokeOpacity="0.22"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              <ellipse
                cx="420"
                cy="185"
                rx="235"
                ry="105"
                fill="none"
                stroke="#75E2E0"
                strokeOpacity="0.32"
                strokeWidth="1.5"
              />
              <ellipse
                cx="420"
                cy="185"
                rx="145"
                ry="62"
                fill="#2CACAD"
                fillOpacity="0.14"
                stroke="#75E2E0"
                strokeOpacity="0.55"
                strokeWidth="1.5"
              />
            </svg>

            {state.spiderFrames.map((frame) => {
              const isSelected = frame.id === selectedFrame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => setSelectedFrame(frame)}
                  style={{ left: `${frame.x}%`, top: `${frame.y}%` }}
                  title={`${frame.code} (${frame.depth})`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full transition ${
                    isSelected
                      ? 'z-10 h-5 w-5 border-2 border-white bg-[#02364A] ring-4 ring-[#75E2E0]/45'
                      : 'h-3.5 w-3.5 bg-[#75E2E0] hover:scale-125 hover:bg-white'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute inset-1 rounded-full bg-[#75E2E0]" />
                  )}
                </button>
              );
            })}

            <div className="absolute right-4 bottom-4 left-4 max-w-md rounded-xl border border-[#75E2E0]/35 bg-[#02364A]/90 px-4 py-3 text-white backdrop-blur-xs">
              <p className="text-[11px] font-bold tracking-[0.06em] text-[#75E2E0] uppercase">
                Teluk Bangsring Sanctuary — Zone B (Active)
              </p>
              <p className="mt-0.5 text-[12px] text-[#DCECE9]">
                {selectedFrame.code} • GPS: {selectedFrame.gps} • Depth:{' '}
                {selectedFrame.depth} ({selectedFrame.fragments} fragments)
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-[#CBE8E3] bg-[#E3F7F3] p-5 shadow-xs xl:col-span-4">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              Oceanographic Telemetry
            </h2>
            <p className="mt-0.5 text-[12px] text-[#35636E]">
              Live subsea sensor feed • Updated 5 mins ago
            </p>

            <div className="mt-4 divide-y divide-[#E7F2F0] rounded-xl border border-[#DCECE9] bg-white px-4">
              {telemetryRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2 py-3 text-[12.5px]"
                >
                  <span className="text-[#5C838C]">{row.label}</span>
                  <span className="text-right font-bold text-[#02364A]">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setDiverRequested(true);
              onNotify(
                `Ad-Hoc 4K Photo Pass requested for ${selectedFrame.code} (PIC: Pak Sugeng)`
              );
            }}
            className="mt-4 w-full cursor-pointer rounded-xl bg-[#2CACAD] px-4 py-3 text-[13px] font-bold text-white shadow-xs transition hover:bg-[#239495]"
          >
            {diverRequested
              ? '✓ Diver Ad-Hoc Pass Scheduled'
              : 'Request Diver Ad-Hoc Photo Pass'}
          </button>
        </section>
      </div>

      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#02364A]">
              Verified Underwater Photographic Evidence
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#5C838C]">
              Chronological 4K macro &amp; wide-angle reef monitoring with
              embedded GPS EXIF metadata
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-[#DCECE9] bg-[#F4FAF9] p-1">
            {(
              ['All Months', 'Month 1', 'Month 3', 'Month 6'] as MonthFilter[]
            ).map((tab) => {
              const active = monthFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setMonthFilter(tab)}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-[12px] font-semibold transition ${
                    active
                      ? 'bg-[#02364A] text-white shadow-xs'
                      : 'text-[#35636E] hover:text-[#02364A]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {filteredPhotos.map((photo) => (
            <article
              key={photo.id}
              className="flex flex-col overflow-hidden rounded-xl border border-[#DCECE9] bg-[#F7FCFB] transition hover:border-[#2CACAD] hover:shadow-md"
            >
              <div className="relative aspect-[16/11] w-full overflow-hidden bg-[#02364A]">
                <img
                  src={photo.imageUrl}
                  alt={photo.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#02364A]/85 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#75E2E0]" />
                  4K RAW EXIF
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="text-[14px] font-bold text-[#02364A]">
                    {photo.title}
                  </h3>
                  <p className="mt-1 text-[12px] text-[#4C737C]">
                    {photo.subtitle}
                  </p>
                  <p className="mt-1 text-[11.5px] font-medium text-[#5C838C]">
                    {photo.date} • {photo.depth}
                  </p>
                </div>

                <div className="mt-4 space-y-3 border-t border-[#E3F2F0] pt-3">
                  <button
                    type="button"
                    onClick={() => setActiveExifPhoto(photo)}
                    className="cursor-pointer text-[12px] font-bold text-[#2CACAD] transition hover:text-[#024D60]"
                  >
                    View Full EXIF Metadata →
                  </button>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#A8DAD4] bg-[#E3F7F3] px-2.5 py-1 text-[11px] font-bold text-[#024D60]">
                      <Check className="h-3 w-3 text-[#024D60]" />
                      {photo.verifiedLabel}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {activeExifPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02364A]/55 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCECE9] bg-white shadow-2xl">
            <div className="relative h-48 w-full bg-[#02364A]">
              <img
                src={activeExifPhoto.imageUrl}
                alt={activeExifPhoto.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveExifPhoto(null)}
                className="absolute top-3 right-3 rounded-full bg-[#02364A]/80 p-1.5 text-white hover:bg-[#02364A]"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="absolute right-4 bottom-3 left-4 flex items-center justify-between text-white">
                <span className="font-heading text-base font-bold drop-shadow">
                  {activeExifPhoto.title}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#2CACAD] px-2.5 py-0.5 text-[11px] font-bold">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  EXIF Verified
                </span>
              </div>
            </div>

            <div className="p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#024D60]">
                <MapPin className="h-4 w-4 text-[#2CACAD]" />
                <span>
                  {activeExifPhoto.exif.latitude},{' '}
                  {activeExifPhoto.exif.longitude} • Depth{' '}
                  {activeExifPhoto.exif.depthMeters}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-[#F4FAF9] p-3.5 text-xs">
                <div>
                  <p className="text-[10.5px] font-semibold text-[#5C838C]">
                    Camera Station
                  </p>
                  <p className="font-bold text-[#02364A]">
                    {activeExifPhoto.exif.camera}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] font-semibold text-[#5C838C]">
                    Resolution
                  </p>
                  <p className="font-bold text-[#02364A]">
                    {activeExifPhoto.exif.resolution}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] font-semibold text-[#5C838C]">
                    Exposure
                  </p>
                  <p className="font-bold text-[#02364A]">
                    {activeExifPhoto.exif.iso} • {activeExifPhoto.exif.shutter}{' '}
                    • {activeExifPhoto.exif.aperture}
                  </p>
                </div>
                <div>
                  <p className="text-[10.5px] font-semibold text-[#5C838C]">
                    Captured Timestamp
                  </p>
                  <p className="font-bold text-[#02364A]">
                    {activeExifPhoto.exif.capturedAt}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10.5px] font-semibold text-[#5C838C]">
                    Certified Diver PIC
                  </p>
                  <p className="font-bold text-[#02364A]">
                    {activeExifPhoto.exif.diverPic}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10.5px] font-semibold text-[#5C838C]">
                    SHA-256 Tamper-Evident Checksum
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-[#024D60]">
                    {activeExifPhoto.exif.sha256}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveExifPhoto(null)}
                  className="cursor-pointer rounded-xl bg-[#02364A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#024D60]"
                >
                  Close Metadata
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
