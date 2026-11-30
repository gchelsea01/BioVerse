import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#2CACAD]/40 bg-[#02364A] px-4 py-3 text-xs font-semibold text-white shadow-xl">
      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#75E2E0]" />
      <span>{message}</span>
    </div>
  );
}
