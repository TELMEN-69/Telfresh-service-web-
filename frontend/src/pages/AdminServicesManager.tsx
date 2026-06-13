import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { Service } from '../types';

interface AdminService extends Omit<Service, 'category' | 'location'> {
  category?: { name?: string } | string;
  location?: { name?: string } | string;
  isApproved: boolean;
  createdAt?: string;
}

type ToastType = 'success' | 'error';

interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

const AdminServicesManager = () => {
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
      console.error('Failed to load admin services:', error);
      showToast('Unable to load services. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const showToast = (message: string, type: ToastType) => {
    const toastId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToast({ id: toastId, message, type });
    window.setTimeout(() => {
      setToast((current) => (current?.id === toastId ? null : current));
    }, 3000);
  };

  const handleApprove = async (serviceId: string) => {
    setActionLoadingId(serviceId);
    try {
      const response = await api.put(`/admin/services/${serviceId}/approve`);
      if (response.data?.success) {
        setServices((prev) =>
          prev.map((service) =>
            service.id === serviceId ? { ...service, isApproved: true } : service
          )
        );
        showToast('Service approved successfully.', 'success');
      } else {
        showToast(response.data?.message || 'Approval failed.', 'error');
      }
    } catch (error: any) {
      console.error('Approve service failed:', error);
      showToast(error?.response?.data?.message || 'Approval request failed.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (serviceId: string) => {
    if (!window.confirm('Rejecting a service will delete it permanently. Continue?')) {
      return;
    }

    setActionLoadingId(serviceId);
    try {
      const response = await api.delete(`/admin/services/${serviceId}/reject`);
      if (response.data?.success) {
        setServices((prev) => prev.filter((service) => service.id !== serviceId));
        showToast('Service rejected and removed.', 'success');
      } else {
        showToast(response.data?.message || 'Reject failed.', 'error');
      }
    } catch (error: any) {
      console.error('Reject service failed:', error);
      showToast(error?.response?.data?.message || 'Reject request failed.', 'error');
    } finally {
      setActionLoadingId(null);
    }
  };

  const tableRows = useMemo(
    () =>
      services.map((service) => {
        const categoryName =
          typeof service.category === 'string'
            ? service.category
            : service.category?.name || 'Unknown';
        const locationName =
          typeof service.location === 'string'
            ? service.location
            : service.location?.name || 'Unknown';

        return (
          <tr key={service.id} className="border-t border-slate-800/90 hover:bg-slate-950/80">
            <td className="px-4 py-4 text-sm text-slate-100">{service.name}</td>
            <td className="px-4 py-4 text-sm text-slate-400 max-w-[220px] truncate">
              {service.description || 'No description'}
            </td>
            <td className="px-4 py-4 text-sm text-slate-100">{categoryName}</td>
            <td className="px-4 py-4 text-sm text-slate-100">{locationName}</td>
            <td className="px-4 py-4 text-sm text-slate-100">
              {service.isApproved ? (
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
                  Approved
                </span>
              ) : (
                <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
                  Pending
                </span>
              )}
            </td>
            <td className="px-4 py-4 text-sm text-slate-100">{service.price ? `$${service.price.toFixed(2)}` : '—'}</td>
            <td className="px-4 py-4 text-sm text-slate-100 whitespace-nowrap">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:pointer-events-none disabled:opacity-50"
                  onClick={() => handleApprove(service.id)}
                  disabled={service.isApproved || actionLoadingId === service.id}
                >
                  {actionLoadingId === service.id ? 'Processing...' : service.isApproved ? 'Approved' : 'Approve'}
                </button>
                <button
                  type="button"
                  className="rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-red-400 disabled:pointer-events-none disabled:opacity-50"
                  onClick={() => handleReject(service.id)}
                  disabled={actionLoadingId === service.id}
                >
                  {actionLoadingId === service.id ? 'Processing...' : 'Reject'}
                </button>
              </div>
            </td>
          </tr>
        );
      }),
    [services, actionLoadingId]
  );

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Admin Dashboard</p>
            <h1 className="mt-3 text-3xl font-semibold text-white">Service Approval Manager</h1>
            <p className="mt-2 max-w-2xl text-slate-400">
              Review pending services, approve trusted entries, or reject invalid content.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchServices}
            className="inline-flex items-center justify-center rounded-full bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400"
          >
            Refresh list
          </button>
        </div>
      </div>

      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-4 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center">
            <div className="text-slate-400">Loading services...</div>
          </div>
        ) : services.length === 0 ? (
          <div className="flex min-h-[280px] items-center justify-center text-slate-400">
            No services are available for review.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full table-auto border-separate border-spacing-y-3 text-left">
              <thead>
                <tr className="text-sm uppercase tracking-[0.3em] text-slate-500">
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>{tableRows}</tbody>
            </table>
          </div>
        )}
      </div>

      {toast ? (
        <div
          className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-3xl border px-5 py-4 shadow-2xl shadow-slate-950/40 ${
            toast.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          <p className="text-sm">{toast.message}</p>
        </div>
      ) : null}
    </div>
  );
};

export default AdminServicesManager;
