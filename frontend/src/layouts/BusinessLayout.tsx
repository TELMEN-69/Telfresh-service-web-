import { ReactNode } from 'react';
import BusinessSidebar from '../components/BusinessSidebar';
import { useAppContext } from '../context/AppContext';

export default function BusinessLayout({ children }: { children?: ReactNode }) {
  const { darkMode } = useAppContext();

  return (
    <div
      className={`min-h-screen transition-colors ${
        darkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#f3fbf6] text-slate-900'
      }`}
    >
      <div className="flex gap-8">
        <div className="w-64 flex-shrink-0 pl-4 pt-8 sm:pl-6 lg:pl-8">
          <BusinessSidebar />
        </div>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
