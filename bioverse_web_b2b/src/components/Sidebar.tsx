import { LogIn, LogOut, X } from 'lucide-react';
import type { B2BPageId, CorporateSettingsState } from '../types/b2b';

interface SidebarProps {
  activePage: B2BPageId;
  onSelectPage: (page: B2BPageId) => void;
  settings: CorporateSettingsState;
  auditReadiness: number;
  isLiveApi: boolean;
  userEmail: string | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MENU_ITEMS: { id: B2BPageId; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'visual-proof', label: 'Visual Proof' },
  { id: 'esg-reports', label: 'ESG Reports' },
  { id: 'brand-assets', label: 'Brand Assets' },
  { id: 'contracts', label: 'Contracts & Billing' },
  { id: 'mission-review', label: 'Mission Review' },
  { id: 'settings', label: 'Settings' },
];

export function Sidebar({
  activePage,
  onSelectPage,
  settings,
  auditReadiness,
  isLiveApi,
  userEmail,
  onOpenLogin,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const companyInitials = settings.shortName
    .split(' ')
    .filter((w) => w.toUpperCase() !== 'PT')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'SM';

  const content = (
    <aside className="flex h-full w-[240px] flex-col justify-between border-r border-[#DCECE9] bg-white px-4 py-5">
      <div>
        <div className="mb-5 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <img
              src="/logo_mark.svg"
              alt="BioVerse"
              className="h-7 w-auto object-contain"
            />
            <span className="font-heading text-[18px] font-bold tracking-tight text-[#02364A]">
              BioVerse
            </span>
            <span className="rounded border border-[#A8DAD4] bg-[#EAF8F6] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#024D60]">
              B2B
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-[#024D60] hover:bg-[#EAF8F6] lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-6 flex items-center gap-3 rounded-xl border border-[#CBE8E3] bg-[#E2F6F2] px-3 py-3">
          {settings.logoDataUrl ? (
            <img
              src={settings.logoDataUrl}
              alt={settings.shortName}
              className="h-9 w-9 shrink-0 rounded-full border border-[#CBE8E3] bg-white object-contain p-1"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#02364A] text-xs font-bold text-white">
              {companyInitials}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-bold text-[#02364A]">
              {settings.shortName}
            </p>
            <p className="truncate text-[10.5px] font-medium text-[#2A6F7D]">
              OJK Ticker: {settings.ojkTicker}
            </p>
          </div>
        </div>

        <p className="mb-2.5 px-1 text-[10px] font-bold tracking-[0.08em] text-[#5C838C] uppercase">
          Enterprise Menu
        </p>
        <nav className="space-y-2">
          {MENU_ITEMS.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
                className={`relative flex w-full items-center rounded-xl px-4 py-2.5 text-left text-[13.5px] font-semibold transition-all ${
                  isActive
                    ? 'bg-[#02364A] text-white shadow-sm'
                    : 'border border-[#DCECE9] bg-white text-[#02364A] hover:border-[#2CACAD] hover:bg-[#F3FBF9]'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#2CACAD]" />
                )}
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2.5 pt-4">
        <div className="rounded-xl bg-[#02364A] p-4 text-white shadow-md">
          <p className="text-[10px] font-bold tracking-wider text-[#75E2E0] uppercase">
            POJK 51 / GRI 304
          </p>
          <p className="mt-1 text-[13.5px] font-bold">
            Audit Readiness: {auditReadiness.toFixed(1)}%
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0E4F66]">
            <div
              className="h-full rounded-full bg-[#2CACAD] transition-all duration-500"
              style={{ width: `${Math.min(100, auditReadiness)}%` }}
            />
          </div>
          <p className="mt-2.5 text-[10.5px] text-[#B8D7DE]">
            Verified by Pokmaswas &amp; PwC
          </p>
        </div>

        {isLiveApi ? (
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-between rounded-lg border border-[#CBE8E3] bg-[#EAF8F6] px-3 py-2 text-[11px] font-semibold text-[#024D60] transition hover:bg-[#D9F5F0]"
          >
            <span className="truncate">Live: {userEmail}</span>
            <LogOut className="h-3.5 w-3.5 shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenLogin}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#DCECE9] bg-[#F7FCFB] px-3 py-2 text-[11px] font-semibold text-[#024D60] transition hover:border-[#2CACAD] hover:bg-[#EAF8F6]"
          >
            <LogIn className="h-3.5 w-3.5" />
            Connect Live B2B API
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden shrink-0 lg:block">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#02364A]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
