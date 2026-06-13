import { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

function Footer() {
  return (
    <footer className="border-t border-slate-800/90 bg-slate-950/90 py-8 transition-colors dark:border-slate-800/90 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 text-center text-slate-400 sm:px-6 md:flex-row md:items-center md:justify-between md:text-left lg:px-8">
        <p>© {new Date().getFullYear()} TELFRESH — Luxury booking for beauty, wellness, and lifestyle.</p>
        <p>Designed for modern service discovery with premium glassmorphism.</p>
      </div>
    </footer>
  );
}

export default function MainLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Navbar />
      <main className="relative">
        {children || <Outlet />}
      </main>
      <Footer />
    </div>
  );
}
