import { useEffect, useState } from 'react';
import api from '../services/api';
import { Service } from '../types';

interface AdminService extends Omit<Service, 'category' | 'location'> {
  isApproved: boolean;
  category?: string | { name?: string };
  location?: string | { name?: string };
}

type ToastVariant = 'success' | 'error';

interface ToastMessage {
  id: string;
  text: string;
  variant: ToastVariant;
}

export default function AdminServiceList() {
  const [services, setServices] = useState<AdminService[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/services');
      const serviceData: AdminService[] = response.data?.data?.services || [];
      setServices(serviceData);
    } catch (error: any) {
      console.error('Error fetching admin services:', error);
      showToast('Unable to load services. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const showToast = (text: string, variant: ToastVariant) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToast({ id, text, variant });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3000);
  };

  const handleApprove = async (serviceId: string) => {
    setActionLoadingId(serviceId);
    try {
      const response = await api.put(`/admin/services/${serviceId}/approve`);
      if (response.data?.success) {
        setServices((prev) =>
          prev.map((item) =>
            item.id === serviceId ? { ...item, isApproved: true } : item
          )
        );
        showToast('Service approved successfully.', 'success');
      } else {
        showToast(response.data?.message || 'Approval failed.', 'error');
      }
    } catch (error: any) {
      console.error('Approve failed:', error);
      showToast(error?.response?.data?.message || 'Approval request failed.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (serviceId: string) => {
    if (!window.confirm('Rejecting this service will remove it permanently. Continue?')) {
      return;
    }

    setActionLoadingId(serviceId);
    try {
      const response = await api.delete(`/admin/services/${serviceId}/reject`);
      if (response.data?.success) {
        setServices((prev) => prev.filter((item) => item.id !== serviceId));
        showToast('Service rejected and removed.', 'success');
      } else {
        showToast(response.data?.message || 'Reject failed.', 'error');
      }
    } catch (error: any) {
      console.error('Reject failed:', error);
      showToast(error?.response?.data?.message || 'Reject request failed.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-slate-500">Admin Services</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Pending & Approved Services</h2>
          <p className="mt-1 text-sm text-slate-400">
            Review service submissions and approve or reject them from the admin panel.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchServices}
          className="inline-flex items-center justify-center rounded-full bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-3xl bg-slate-900/80 p-8 text-center text-slate-400">
          Loading services...
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-3xl bg-slate-900/80 p-8 text-center text-slate-400">
          No services found.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-y-3 text-left">
            <thead>
              <tr className="text-sm uppercase tracking-[0.3em] text-slate-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr
                  key={service.id}
                  className="rounded-3xl border border-slate-800/90 bg-slate-900/80"
                >
                  <td className="px-4 py-4 align-top text-sm text-white">
                    {service.name}
                  </td>
                  <td className="px-4 py-4 align-top text-sm text-slate-300 max-w-[360px] truncate">
                    {service.description || 'No description provided.'}
                  </td>
                  <td className="px-4 py-4 align-top text-sm text-slate-100">
                    {service.price != null ? `$${service.price.toFixed(2)}` : 'N/A'}
                  </td>
                  <td className="px-4 py-4 align-top text-sm">
                    {service.isApproved ? (
                      <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                        Approved
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 align-top text-sm">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleApprove(service.id)}
                        disabled={service.isApproved || actionLoadingId === service.id}
                        className="rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 disabled:pointer-events-none"
                      >
                        {actionLoadingId === service.id ? 'Working...' : service.isApproved ? 'Approved' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReject(service.id)}
                        disabled={actionLoadingId === service.id}
                        className="rounded-full bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-400 disabled:opacity-50 disabled:pointer-events-none"
                      >
                        {actionLoadingId === service.id ? 'Working...' : 'Reject'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-3xl border px-5 py-4 shadow-2xl shadow-slate-950/40 ${
            toast.variant === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          <p className="text-sm">{toast.text}</p>
        </div>
      )}
    </div>
  );
}
