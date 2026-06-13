export default function LoadingFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-24 text-center">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-emerald-400/20 border-t-emerald-400" />
        <p className="mt-6 text-lg font-semibold text-white">Loading TELFRESH experience...</p>
        <p className="mt-2 text-sm text-slate-400">Please wait while we prepare your premium booking dashboard.</p>
      </div>
    </div>
  );
}
