import { ReactNode } from 'react';
import { useAppContext } from '../context/AppContext';

export default function AuthLayout({ children }: { children: ReactNode }) {
  const { darkMode } = useAppContext();

  return (
    <div
      className={`min-h-screen transition-colors ${
        darkMode
          ? 'bg-slate-950 text-slate-100'
          : 'bg-gradient-to-b from-emerald-50 via-white to-slate-100 text-slate-900'
      }`}
    >
      <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div
          className={`w-full rounded-[2rem] border p-8 backdrop-blur-xl transition-colors ${
            darkMode
              ? 'border-slate-800/90 bg-slate-950/85 shadow-glow shadow-slate-950/20'
              : 'border-emerald-900/10 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.12)]'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
