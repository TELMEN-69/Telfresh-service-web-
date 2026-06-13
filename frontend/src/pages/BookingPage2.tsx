import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, Clock, User, CheckCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

type Step = 'service' | 'date' | 'time' | 'details' | 'confirm';

const BookingPage: React.FC = () => {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  const { businesses, user, getServiceById, getAvailableTimeSlots, createBooking } = useAppContext();

  const [step, setStep] = useState<Step>('service');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerNotes, setCustomerNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const business = useMemo(() => {
    if (!serviceId) return null;
    for (const b of businesses) {
      if (b.services.some(s => s.id === serviceId)) return b;
    }
    return null;
  }, [serviceId, businesses]);

  const service = useMemo(() => {
    if (!business || !serviceId) return null;
    return business.services.find(s => s.id === serviceId);
  }, [business, serviceId]);

  const availableSlots = useMemo(() => {
    if (!serviceId || !business) return [];
    return getAvailableTimeSlots(serviceId, business.id, date);
  }, [serviceId, business, date, getAvailableTimeSlots]);

  if (!service || !business) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-[2rem] border border-red-500/20 bg-red-500/5 p-8 text-center">
          <p className="text-slate-400">Service not found</p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 rounded-full bg-emerald-500 px-6 py-3 text-white font-semibold hover:bg-emerald-400"
          >
            Back Home
          </button>
        </div>
      </div>
    );
  }

  const handleConfirm = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setLoading(true);
    try {
      createBooking({
        serviceId: service.id,
        businessId: business.id,
        userId: user.id,
        date,
        time,
        customerName,
        customerPhone,
        customerNotes,
        status: 'upcoming',
      });
      navigate('/bookings', { state: { success: true } });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <button
        onClick={() => navigate(-1)}
        className="mb-4 flex items-center gap-2 text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      {/* Progress */}
      <div className="mb-8 flex items-center justify-between">
        {(['service', 'date', 'time', 'details', 'confirm'] as const).map((s, idx) => (
          <div key={s} className="flex flex-col items-center">
            <div
              className={`h-10 w-10 rounded-full border-2 flex items-center justify-center ${
                step === s
                  ? 'border-emerald-400 bg-emerald-400/10'
                  : ['service', 'date', 'time', 'details', 'confirm'].indexOf(step) > idx
                  ? 'border-emerald-500 bg-emerald-500'
                  : 'border-slate-600'
              }`}
            >
              {idx + 1}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
        {/* Step 1: Service */}
        {step === 'service' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Service Details</h2>
            <div className="rounded-3xl border border-slate-700/50 bg-slate-900/80 p-6">
              <h3 className="text-lg font-semibold text-white">{service.name}</h3>
              <p className="mt-1 text-slate-400">{business.name}</p>
              <div className="mt-4 flex items-center gap-4">
                <span className="text-emerald-400">₮{service.price.toLocaleString()}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-400">{service.duration} min</span>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Date */}
        {step === 'date' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Select Date</h2>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
            />
          </div>
        )}

        {/* Step 3: Time */}
        {step === 'time' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Select Time</h2>
            {availableSlots.length === 0 ? (
              <p className="text-slate-400">No available times for this date</p>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                {availableSlots.map((slot) => (
                  <button
                    key={slot}
                    onClick={() => setTime(slot)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      time === slot
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : 'border-slate-700 bg-slate-900/50 text-white hover:border-slate-600'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 4: Details */}
        {step === 'details' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white">Your Details</h2>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Phone</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Notes (Optional)</label>
              <textarea
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white"
                rows={3}
              />
            </div>
          </div>
        )}

        {/* Step 5: Confirm */}
        {step === 'confirm' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-semibold text-white">Confirm Booking</h2>
            <div className="space-y-4 rounded-3xl border border-slate-700/50 bg-slate-900/80 p-6">
              <div className="flex justify-between">
                <span className="text-slate-400">Service:</span>
                <span className="text-white font-semibold">{service.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Business:</span>
                <span className="text-white font-semibold">{business.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Date:</span>
                <span className="text-white font-semibold">{new Date(date).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Time:</span>
                <span className="text-white font-semibold">{time}</span>
              </div>
              <div className="flex justify-between border-t border-slate-700 pt-4">
                <span className="text-slate-400">Total:</span>
                <span className="text-emerald-400 font-semibold">₮{service.price.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="mt-8 flex justify-between">
        <button
          onClick={() => {
            const steps: Step[] = ['service', 'date', 'time', 'details', 'confirm'];
            const idx = steps.indexOf(step);
            if (idx > 0) setStep(steps[idx - 1]);
          }}
          disabled={step === 'service'}
          className="flex items-center gap-2 rounded-full border border-slate-700 px-6 py-3 text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {step === 'confirm' ? (
          <button
            onClick={handleConfirm}
            disabled={loading || !user}
            className="flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? 'Booking...' : 'Confirm'} <CheckCircle className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => {
              const steps: Step[] = ['service', 'date', 'time', 'details', 'confirm'];
              const idx = steps.indexOf(step);
              if (idx < steps.length - 1) setStep(steps[idx + 1]);
            }}
            disabled={
              (step === 'date' && !date) ||
              (step === 'time' && !time) ||
              (step === 'details' && (!customerName || !customerPhone))
            }
            className="flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            Next <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default BookingPage;