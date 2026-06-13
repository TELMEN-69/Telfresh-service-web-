import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Building2, LaptopMinimal, Lock, Moon, Sun, UserCog } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useCategories } from '../hooks/useCategories';
import { supportRequestApi } from '../services/api';
import { SupportRequest } from '../types';

type FormState = {
  businessName: string;
  businessCategory: string;
  suggestedCategory: string;
  phone: string;
  businessEmail: string;
  address: string;
  description: string;
  message: string;
};

const INITIAL_FORM_STATE: FormState = {
  businessName: '',
  businessCategory: '',
  suggestedCategory: '',
  phone: '',
  businessEmail: '',
  address: '',
  description: '',
  message: '',
};

const BUSINESS_CATEGORY_OPTIONS = ['Бусад'] as const;

const MIN_MESSAGE_LENGTH = 10;

function getStatusLabel(request: SupportRequest | null): string {
  if (!request) return 'Хүсэлт илгээгээгүй';

  switch (request.status) {
    case 'pending':
      return 'Хүлээгдэж байна';
    case 'approved':
      return 'Зөвшөөрөгдсөн';
    case 'rejected':
      return 'Татгалзсан';
    default:
      return request.status;
  }
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user, language, setLanguage, darkMode, toggleTheme, t } = useAppContext();
  const { categories, isLoading: categoriesLoading, isError: categoriesHasError, refetchCategories } = useCategories();

  const [form, setForm] = useState<FormState>(INITIAL_FORM_STATE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latestRequest, setLatestRequest] = useState<SupportRequest | null>(null);
  const [requestLoading, setRequestLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'user') {
      setLatestRequest(null);
      return;
    }

    let mounted = true;

    const loadRequests = async () => {
      setRequestLoading(true);

      try {
        const requests = await supportRequestApi.fetchMyRequests();
        if (!mounted) return;

        const businessRequests = requests
          .filter((request) => request.requestType === 'business_upgrade')
          .sort((left, right) => {
            const leftTime = new Date(left.createdAt ?? 0).getTime();
            const rightTime = new Date(right.createdAt ?? 0).getTime();
            return rightTime - leftTime;
          });

        setLatestRequest(businessRequests[0] ?? null);
      } catch {
        if (!mounted) return;
        setLatestRequest(null);
      } finally {
        if (!mounted) return;
        setRequestLoading(false);
      }
    };

    void loadRequests();

    return () => {
      mounted = false;
    };
  }, [user]);

  const languageOptions = useMemo(
    () =>
      [
        { code: 'mn', label: 'Монгол' },
        { code: 'en', label: 'English' },
      ] as const,
    []
  );

  const isBusinessAccount = user?.role === 'businessman' || user?.role === 'admin';
  const latestStatusLabel = getStatusLabel(latestRequest);
  const isPendingRequest = latestRequest?.status === 'pending';
  const isApprovedRequest = latestRequest?.status === 'approved' || isBusinessAccount;
  const isRejectedRequest = latestRequest?.status === 'rejected';
  const needsCategorySuggestion = form.businessCategory === 'Бусад';
  const activeBusinessCategories = categories.filter((category) => category.isActive !== false);

  const handleSubmit = async () => {
    if (!user || user.role !== 'user') return;

    const businessName = form.businessName.trim();
    const businessCategory = form.businessCategory.trim();
    const suggestedCategory = form.suggestedCategory.trim();
    const phone = form.phone.trim();
    const businessEmail = form.businessEmail.trim();
    const address = form.address.trim();
    const description = form.description.trim();
    const message = form.message.trim();

    if (!businessName || !businessCategory || !phone || !businessEmail || !address || !description || !message) {
      setFormError('Бүх талбарыг бөглөнө үү.');
      return;
    }

    if (message.length < MIN_MESSAGE_LENGTH) {
      setFormError('Хүсэлтийн тайлбар хамгийн багадаа 10 тэмдэгт байх ёстой.');
      return;
    }

    if (needsCategorySuggestion && !suggestedCategory) {
      setFormError('Шинэ ангилал санал болгох талбарыг бөглөнө үү.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    setFormSuccess('');

    try {
      const request = await supportRequestApi.createBusinessUpgradeRequest({
        businessName,
        businessCategory,
        suggestedCategory: needsCategorySuggestion ? suggestedCategory : undefined,
        phone,
        businessEmail,
        address,
        description,
        message,
      });

      setLatestRequest(request);
      setFormSuccess('Бизнес эрхлэгч болох хүсэлт амжилттай илгээгдлээ. Admin шалгасны дараа танд мэдэгдэл очно.');
      setForm(INITIAL_FORM_STATE);
    } catch (error) {
      const status = typeof error === 'object' && error && 'status' in error ? (error as { status?: number }).status : undefined;
      const message = error instanceof Error ? error.message : '';

      if (status === 404) {
        setFormError('Хүсэлт илгээх API олдсонгүй. Серверийн route тохиргоог шалгана уу.');
      } else if (message && !message.includes('No metadata for "SupportRequest" was found')) {
        setFormError(message);
      } else {
        setFormError('Хүсэлт илгээх үед алдаа гарлаа. Дахин оролдоно уу.');
      }

      setFormSuccess('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300">
                {t('settings.badge')}
              </div>
              <div>
                <h1 className="text-4xl font-semibold text-white">{t('settings.title')}</h1>
                <p className="mt-3 max-w-2xl text-slate-400">{t('settings.description')}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <UserCog className="h-4 w-4" />
              {t('settings.accountSettings')}
            </button>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="text-2xl font-semibold text-white">{t('settings.language')}</h2>
            <p className="mt-2 text-sm text-slate-400">{t('settings.languageDescription')}</p>

            <div className="mt-6 space-y-4">
              {languageOptions.map((option) => {
                const isActive = option.code === language;
                return (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => setLanguage(option.code)}
                    className={[
                      'w-full rounded-3xl border bg-slate-900/80 px-4 py-4 text-left text-white transition hover:bg-slate-900',
                      isActive
                        ? 'border-emerald-400 hover:border-emerald-300'
                        : 'border-slate-700 hover:border-slate-500',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium">{option.label}</span>
                      {isActive ? (
                        <span className="rounded-full bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950">
                          {t('settings.active')}
                        </span>
                      ) : (
                        <span className="rounded-full border border-slate-700 px-3 py-1 text-xs font-semibold text-slate-400">
                          {t('buttons.select')}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              {darkMode ? <Moon className="h-5 w-5 text-emerald-400" /> : <Sun className="h-5 w-5 text-amber-400" />}
              <h2 className="text-2xl font-semibold text-white">{t('settings.theme')}</h2>
            </div>
            <p className="mt-2 text-sm text-slate-400">{t('settings.themeDescription')}</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={darkMode ? toggleTheme : undefined}
                disabled={!darkMode}
                className={[
                  'rounded-[1.75rem] border p-5 text-left transition',
                  darkMode
                    ? 'border-emerald-400 bg-emerald-500/10 text-white shadow-lg shadow-emerald-950/20'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Sun className="h-5 w-5 text-amber-400" />
                    <span className="text-sm font-semibold">{t('settings.lightMode')}</span>
                  </div>
                  {!darkMode ? (
                    <span className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-950">
                      Сонгогдсон
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  {t('settings.lightModeDescription')}
                </p>
              </button>

              <button
                type="button"
                onClick={!darkMode ? toggleTheme : undefined}
                disabled={darkMode}
                className={[
                  'rounded-[1.75rem] border p-5 text-left transition',
                  darkMode
                    ? 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                    : 'border-emerald-400 bg-emerald-500/10 text-white shadow-lg shadow-emerald-950/20',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Moon className="h-5 w-5 text-emerald-400" />
                    <span className="text-sm font-semibold">{t('settings.darkMode')}</span>
                  </div>
                  {darkMode ? (
                    <span className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-950">
                      Сонгогдсон
                    </span>
                  ) : null}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">
                  {t('settings.darkModeDescription')}
                </p>
              </button>
            </div>

            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
              <LaptopMinimal className="h-4 w-4 text-slate-400" />
              {t('settings.currentTheme')}: {darkMode ? t('settings.darkMode') : t('settings.lightMode')}
            </div>
          </section>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 text-emerald-400" />
              <h2 className="text-2xl font-semibold text-white">{t('settings.notifications')}</h2>
            </div>
            <p className="mt-4 text-slate-400">{t('settings.notificationsDescription')}</p>
          </section>

          <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <Lock className="h-5 w-5 text-emerald-400" />
              <h2 className="text-2xl font-semibold text-white">{t('settings.security')}</h2>
            </div>
            <p className="mt-4 text-slate-400">{t('settings.securityDescription')}</p>
          </section>
        </div>

        <section className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <Building2 className="h-5 w-5 text-emerald-400" />
                <h2 className="text-2xl font-semibold text-white">Бизнес эрхлэгч болох хүсэлт</h2>
              </div>
              <p className="max-w-3xl text-slate-400">
                Үйлчилгээний газар бүртгэхийн тулд эхлээд бизнес эрхлэгчийн эрх авах хүсэлт илгээнэ.
                Admin зөвшөөрсний дараа та бизнес самбараас үйлчилгээний газраа бүртгэх боломжтой.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-sm text-slate-300">
              Төлөв: {requestLoading ? 'Ачаалж байна...' : latestStatusLabel}
            </div>
          </div>

          <div className="mt-5 rounded-3xl border border-slate-800 bg-slate-900/50 p-5 text-sm leading-relaxed text-slate-300">
            <p>• Үйл ажиллагааны төрөл нь таны бизнесийн чиглэлийг admin-д танилцуулах мэдээлэл юм.</p>
            <p className="mt-2">• Энэ талбар нь системийн ангиллыг шууд нэмэхгүй.</p>
            <p className="mt-2">• Хэрэв тохирох ангилал байхгүй бол шинэ ангилал санал болгож болно.</p>
          </div>

          {isApprovedRequest ? (
            <div className="mt-6 rounded-[1.75rem] border border-emerald-400/20 bg-emerald-500/10 p-6">
              <h3 className="text-xl font-semibold text-white">Бизнес эрхлэгчийн эрх идэвхтэй байна</h3>
              <p className="mt-2 text-slate-300">
                Та одоо бизнес самбар дээрээс үйлчилгээний газар бүртгэж, үйлчилгээ нэмэх боломжтой.
              </p>
              <button
                type="button"
                onClick={() => navigate('/business')}
                className="mt-5 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Бизнес самбар руу очих
              </button>
            </div>
          ) : isPendingRequest ? (
            <div className="mt-6 rounded-[1.75rem] border border-amber-400/20 bg-amber-500/10 p-6">
              <h3 className="text-xl font-semibold text-white">Хүсэлт хүлээгдэж байна</h3>
              <p className="mt-2 text-slate-300">
                Таны хүсэлт admin шалгаж байна. Баталгаажсаны дараа танд мэдэгдэл очно.
              </p>

              <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-300">
                <p>
                  <span className="text-slate-400">Байгууллагын нэр:</span> {latestRequest?.businessName || '—'}
                </p>
                <p className="mt-2">
                  <span className="text-slate-400">Үйл ажиллагааны төрөл:</span> {latestRequest?.businessCategory || '—'}
                </p>
                {latestRequest?.suggestedCategory ? (
                  <p className="mt-2">
                    <span className="text-slate-400">Санал болгосон ангилал:</span> {latestRequest.suggestedCategory}
                  </p>
                ) : null}
              </div>
            </div>
          ) : isRejectedRequest ? (
            <div className="mt-6 rounded-[1.75rem] border border-rose-400/20 bg-rose-500/10 p-6">
              <h3 className="text-xl font-semibold text-white">Хүсэлт татгалзагдлаа</h3>
              <p className="mt-2 text-slate-300">
                Таны хүсэлт шалгагдаад татгалзсан байна. Доорх формыг шинэчилж дахин илгээнэ үү.
              </p>
              {latestRequest?.adminReply ? (
                <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/50 p-4 text-sm text-slate-200">
                  <p className="text-slate-400">Админы хариу</p>
                  <p className="mt-2 whitespace-pre-wrap">{latestRequest.adminReply}</p>
                </div>
              ) : null}
            </div>
          ) : null}

          {user?.role === 'user' && !isPendingRequest && !isApprovedRequest ? (
            <div className="mt-6 grid gap-4">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-medium text-slate-200">Байгууллагын нэр</span>
                  <input
                    value={form.businessName}
                    onChange={(e) => setForm((prev) => ({ ...prev, businessName: e.target.value }))}
                    className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    placeholder="Жишээ: Tel Fresh Salon"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-medium text-slate-200">Үйл ажиллагааны төрөл</span>
                  <select
                    value={form.businessCategory}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        businessCategory: e.target.value,
                        suggestedCategory: e.target.value === 'Бусад' ? prev.suggestedCategory : '',
                      }))
                    }
                    className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-white outline-none focus:border-emerald-400"
                    disabled={categoriesLoading}
                  >
                    <option value="">{categoriesLoading ? 'Ангилал ачаалж байна...' : 'Сонгох'}</option>
                    {activeBusinessCategories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.icon ? `${category.icon} ` : ''}
                        {category.name}
                      </option>
                    ))}
                    {BUSINESS_CATEGORY_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-slate-500">
                    Таны бизнес ямар чиглэлээр үйл ажиллагаа явуулахыг admin-д танилцуулна.
                  </p>
                  {categoriesHasError ? (
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                      <span>Ангилал ачааллах үед алдаа гарлаа.</span>
                      <button
                        type="button"
                        onClick={() => void refetchCategories()}
                        className="rounded-full border border-rose-300/40 px-3 py-1 text-xs font-semibold text-rose-100"
                      >
                        Дахин оролдох
                      </button>
                    </div>
                  ) : null}
                </label>
              </div>

              {needsCategorySuggestion ? (
                <label className="grid gap-2">
                  <span className="text-sm font-medium text-slate-200">Шинэ ангилал санал болгох</span>
                  <input
                    value={form.suggestedCategory}
                    onChange={(e) => setForm((prev) => ({ ...prev, suggestedCategory: e.target.value }))}
                    className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    placeholder="Жишээ: Хумсны үйлчилгээ"
                  />
                  <p className="text-xs text-slate-500">
                    Энэ нь системд шууд ангилал нэмэхгүй. Admin шалгасны дараа шаардлагатай бол ангилал үүсгэнэ.
                  </p>
                </label>
              ) : null}

              <div className="grid gap-4 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-medium text-slate-200">Утас</span>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    placeholder="+976 99 11 2233"
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-medium text-slate-200">Байгууллагын имэйл</span>
                  <input
                    value={form.businessEmail}
                    onChange={(e) => setForm((prev) => ({ ...prev, businessEmail: e.target.value }))}
                    className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                    placeholder="info@example.com"
                  />
                </label>
              </div>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-200">Байршил / хаяг</span>
                <input
                  value={form.address}
                  onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
                  className="h-12 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                  placeholder="Улаанбаатар, СБД, 1-р хороо"
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-200">Байгууллагын товч тайлбар</span>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  className="min-h-[110px] rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                  placeholder="Танай үйлчилгээний талаар дэлгэрэнгүй..."
                />
              </label>

              <label className="grid gap-2">
                <span className="text-sm font-medium text-slate-200">Хүсэлтийн тайлбар</span>
                <textarea
                  value={form.message}
                  onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
                  className="min-h-[120px] rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white outline-none placeholder:text-slate-500 focus:border-emerald-400"
                  placeholder="Бизнес эрхлэгч болох хүсэлтээ дэлгэрэнгүй бичнэ үү."
                />
              </label>

              {formError ? (
                <div className="rounded-3xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-100">
                  {formError}
                </div>
              ) : null}

              {formSuccess ? (
                <div className="rounded-3xl border border-emerald-400/20 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                  {formSuccess}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-400">
                  Хүсэлт батлагдсаны дараа аккаунт тань business role руу шинэчлэгдэнэ.
                </p>

                <button
                  type="button"
                  onClick={() => void handleSubmit()}
                  disabled={isSubmitting || isPendingRequest || isApprovedRequest}
                  className="rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting
                    ? 'Илгээж байна...'
                    : isPendingRequest
                      ? 'Хүсэлт хүлээгдэж байна'
                      : 'Хүсэлт илгээх'}
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </section>
  );
}
