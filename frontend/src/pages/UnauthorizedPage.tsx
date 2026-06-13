import React from 'react';
import { Link } from 'react-router-dom';

const UnauthorizedPage: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-6">
    <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-900/90 p-8 shadow-xl">
      <h1 className="text-3xl font-semibold mb-4">Access Denied</h1>
      <p className="text-slate-300 mb-6">
        You do not have permission to view this page.
      </p>
      <div className="flex gap-3">
        <Link
          to="/"
          className="rounded-lg bg-sky-500 px-4 py-2 text-white hover:bg-sky-400"
        >
          Go Home
        </Link>
        <Link
          to="/login"
          className="rounded-lg border border-slate-600 px-4 py-2 text-slate-100 hover:bg-slate-800"
        >
          Login
        </Link>
      </div>
    </div>
  </div>
);

export default UnauthorizedPage;
