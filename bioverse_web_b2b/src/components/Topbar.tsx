import { Menu } from 'lucide-react';

interface TopbarProps {
  title: string;
  pillText: string;
  ctaLabel: string;
  onCtaClick: () => void;
  userInitials: string;
  onOpenMobileMenu: () => void;
}

export function Topbar({
  title,
  pillText,
  ctaLabel,
  onCtaClick,
  userInitials,
  onOpenMobileMenu,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#DCECE9] bg-white/95 px-5 py-3.5 backdrop-blur-sm lg:px-7">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-[#DCECE9] p-2 text-[#02364A] hover:bg-[#EAF8F6] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="font-heading text-[18px] font-bold tracking-tight text-[#02364A] sm:text-[20px]">
          {title}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <span className="hidden rounded-xl border border-[#CBE8E3] bg-[#EAF6F4] px-4 py-2 text-[12.5px] font-semibold text-[#024D60] sm:inline-flex">
          {pillText}
        </span>
        <button
          type="button"
          onClick={onCtaClick}
          className="cursor-pointer rounded-xl bg-[#02364A] px-4 py-2.5 text-[12.5px] font-semibold text-white shadow-sm transition hover:bg-[#024D60] active:scale-[0.99]"
        >
          {ctaLabel}
        </button>
        <div
          title="Corporate Admin"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2CACAD] text-xs font-bold text-white shadow-xs"
        >
          {userInitials}
        </div>
      </div>
    </header>
  );
}
