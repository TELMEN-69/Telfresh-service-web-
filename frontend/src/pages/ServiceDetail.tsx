import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Legacy service detail page - redirects to home
 * The new unified DetailPage component at /:category/:id handles all service types
 */
export default function ServiceDetailPage() {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to home page
    navigate('/', { replace: true });
  }, [navigate]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white mb-4">Redirecting...</h1>
        <p className="text-slate-400">Please wait</p>
      </div>
    </div>
  );
}