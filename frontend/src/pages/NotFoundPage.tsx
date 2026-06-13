import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="min-h-[70vh] flex items-center justify-center bg-slate-950 px-4 py-12 text-center">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-10 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        <h1 className="text-6xl font-bold text-white">404</h1>
        <p className="mt-4 text-xl text-slate-300">This page does not exist — but your next luxury booking is just a tap away.</p>
        <Link
          to="/"
          className="mt-8 inline-flex rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          Return Home
        </Link>
      </div>
    </section>
  );
}
