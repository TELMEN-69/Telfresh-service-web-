import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Loader2, Save, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { categoryApi, userApi } from '../services/api';
import { Category } from '../types';

interface UserInterestSelectionProps {
  mode?: 'page' | 'modal';
  onSaved?: () => void;
  onSkip?: () => void;
  onClose?: () => void;
}

function InterestSelectionContent({
  mode = 'page',
  onSaved,
  onSkip,
  onClose,
}: UserInterestSelectionProps) {
  const navigate = useNavigate();
  const { user, t, refreshUserInterests, dismissInterestOnboarding } = useAppContext();

  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [savedCategoryIds, setSavedCategoryIds] = useState<string[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [interestsLoading, setInterestsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [interestError, setInterestError] = useState<string | null>(null);

  const isModal = mode === 'modal';

  const closeModal = () => {
    dismissInterestOnboarding();
    onSkip?.();
    onClose?.();
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    let cancelled = false;

    const loadCategories = async () => {
      setCategoryLoading(true);
      setCategoryError(null);

      try {
        const fetchedCategories = await categoryApi.fetchCategories();
        if (cancelled) return;

        const activeCategories = Array.isArray(fetchedCategories)
          ? fetchedCategories.filter((category) => category.isActive !== false)
          : [];

        setCategories(activeCategories);
      } catch (err) {
        console.error('Failed to load interest categories:', err);
        if (!cancelled) {
          setCategories([]);
          setCategoryError('Сонирхлын ангиллуудыг ачаалж чадсангүй. Дахин ачаална уу.');
        }
      } finally {
        if (!cancelled) {
          setCategoryLoading(false);
        }
      }
    };

    const loadInterests = async () => {
      setInterestsLoading(true);
      setInterestError(null);

      try {
        const userInterests = await userApi.getMyInterests();
        if (cancelled) return;

        const interestIds = Array.isArray(userInterests)
          ? userInterests.map((interest) => interest.categoryId)
          : [];

        setSelectedCategoryIds(interestIds);
        setSavedCategoryIds(interestIds);
      } catch (err) {
        console.error('Failed to load saved interests:', err);
        if (!cancelled) {
          setSelectedCategoryIds([]);
          setSavedCategoryIds([]);
          setInterestError('Өмнө хадгалсан сонирхлыг ачаалж чадсангүй.');
        }
      } finally {
        if (!cancelled) {
          setInterestsLoading(false);
        }
      }
    };

    void loadCategories();
    void loadInterests();

    return () => {
      cancelled = true;
    };
  }, [navigate, user]);

  const toggleCategory = (categoryId: string) => {
    setSelectedCategoryIds((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
    );
  };

  const hasChanges = useMemo(() => {
    if (selectedCategoryIds.length !== savedCategoryIds.length) {
      return true;
    }

    const current = [...selectedCategoryIds].sort();
    const saved = [...savedCategoryIds].sort();

    return current.some((id, index) => id !== saved[index]);
  }, [selectedCategoryIds, savedCategoryIds]);

  const handleReload = async () => {
    if (!user) return;

    setCategoryError(null);
    setInterestError(null);
    setCategoryLoading(true);
    setInterestsLoading(true);

    try {
      const [fetchedCategories, userInterests] = await Promise.all([
        categoryApi.fetchCategories(),
        userApi.getMyInterests(),
      ]);

      const activeCategories = Array.isArray(fetchedCategories)
        ? fetchedCategories.filter((category) => category.isActive !== false)
        : [];
      const interestIds = Array.isArray(userInterests)
        ? userInterests.map((interest) => interest.categoryId)
        : [];

      setCategories(activeCategories);
      setSelectedCategoryIds(interestIds);
      setSavedCategoryIds(interestIds);
    } catch (err) {
      console.error('Failed to reload interest data:', err);
      setCategoryError('Сонирхлын ангиллуудыг ачаалж чадсангүй. Дахин ачаална уу.');
      setInterestError('Өмнө хадгалсан сонирхлыг ачаалж чадсангүй.');
    } finally {
      setCategoryLoading(false);
      setInterestsLoading(false);
    }
  };

  const handleSave = async () => {
    if (selectedCategoryIds.length === 0) {
      setMessage('Та дор хаяж 1 ангилал сонгоно уу.');
      return;
    }

    try {
      setSaving(true);
      setCategoryError(null);
      setInterestError(null);
      setMessage(null);

      await userApi.updateMyInterests(selectedCategoryIds);
      await refreshUserInterests();

      setSavedCategoryIds(selectedCategoryIds);
      setMessage('Сонирхлоо амжилттай хадгаллаа.');

      window.dispatchEvent(new Event('telfresh_user_interests_updated'));
      window.dispatchEvent(new Event('telfresh_recommendations_updated'));

      onSaved?.();

      if (!isModal) {
        navigate('/profile');
      }

      window.setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error('Failed to save interests:', err);
      setMessage('Сонирхол хадгалах үед алдаа гарлаа. Дахин оролдоно уу.');
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <div className="space-y-3">
      {isModal ? (
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-300">
              {t('userInterests.title')}
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-white">{t('userInterests.subtitle')}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{t('userInterests.description')}</p>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900/80 text-slate-200 transition hover:border-emerald-400/40 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="inline-flex items-center gap-2 text-slate-400 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('userInterests.buttons.backToProfile')}
            </button>
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-slate-500">{t('userInterests.title')}</p>
              <h1 className="mt-3 text-3xl font-semibold text-white">{t('userInterests.subtitle')}</h1>
              <p className="max-w-2xl text-slate-400">{t('userInterests.description')}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={!hasChanges || saving || selectedCategoryIds.length === 0 || categories.length === 0}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t('userInterests.buttons.saveSelection')}
          </button>
        </div>
      )}
    </div>
  );

  if (categoryLoading && interestsLoading) {
    return (
      <div
        className={
          isModal
            ? 'fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-4 py-6 backdrop-blur-sm'
            : 'flex min-h-screen items-center justify-center bg-slate-950 px-4 py-6 text-white'
        }
      >
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/95 p-10 text-center shadow-2xl shadow-slate-950/20">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-400" />
          <p className="mt-5 text-slate-300">{t('userInterests.loadingCategories')}</p>
        </div>
      </div>
    );
  }

  const shellClassName = isModal
    ? 'fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 px-4 py-6 backdrop-blur-sm'
    : 'min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-6 lg:px-8';

  const cardClassName = isModal
    ? 'mx-auto w-full max-w-6xl rounded-[2rem] border border-slate-800/90 bg-slate-950/95 p-5 shadow-[0_24px_70px_rgba(2,6,23,0.35)] backdrop-blur-xl sm:p-6'
    : 'rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl';

  const hasCategories = categories.length > 0;
  const selectedCountLabel = `${selectedCategoryIds.length} сонгогдсон`;

  return (
    <div className={shellClassName}>
      <div className={isModal ? 'mx-auto flex min-h-full w-full items-start justify-center' : 'mx-auto max-w-6xl space-y-6'}>
        <div className={isModal ? 'w-full max-w-6xl' : 'space-y-6'}>
          <div className={cardClassName}>
            {header}

            {(categoryError || interestError || message) && (
              <div
                className={`mt-6 rounded-3xl border p-4 text-sm ${
                  categoryError || interestError
                    ? 'border-red-500/20 bg-red-500/10 text-red-200'
                    : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                <p>{categoryError || interestError || message}</p>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm text-slate-500">
                {selectedCountLabel}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {isModal ? (
                  <button
                    type="button"
                    onClick={closeModal}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
                  >
                    {t('buttons.skip')}
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={!hasChanges || saving || selectedCategoryIds.length === 0 || categories.length === 0}
                  onClick={handleSave}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {t('userInterests.buttons.saveSelection')}
                </button>
              </div>
            </div>
          </div>

          <div
            className={
              isModal
                ? 'rounded-[2rem] border border-slate-800/90 bg-slate-950/95 p-5 shadow-[0_24px_70px_rgba(2,6,23,0.35)] backdrop-blur-xl sm:p-6'
                : 'rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl'
            }
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-white">{t('userInterests.availableCategories.title')}</h2>
                <p className="text-slate-400">{t('userInterests.availableCategories.description')}</p>
              </div>

              <button
                type="button"
                onClick={() => void handleReload()}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-700/90 bg-slate-900/80 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-emerald-400/40 hover:text-white"
              >
                <Loader2 className={`h-4 w-4 ${categoryLoading || interestsLoading ? 'animate-spin' : ''}`} />
                Дахин ачаалах
              </button>
            </div>

            {!hasCategories ? (
              <div className="mt-6 rounded-[1.75rem] border border-dashed border-slate-700/80 bg-slate-900/50 p-6 text-center text-slate-400">
                <p className="text-lg font-semibold text-white">Ангилал бүртгэгдээгүй байна</p>
                <p className="mt-2 text-sm">
                  Database-д идэвхтэй ангилал байхгүй тул одоогоор сонголт харуулах боломжгүй байна.
                </p>
              </div>
            ) : (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {categories.map((category) => {
                  const isSelected = selectedCategoryIds.includes(category.id);
                  return (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => toggleCategory(category.id)}
                      className={`group overflow-hidden rounded-[1.75rem] border p-5 text-left transition-all duration-200 ${
                        isSelected
                          ? 'border-emerald-500/70 bg-emerald-500/10 shadow-lg shadow-emerald-500/10'
                          : 'border-slate-800/70 bg-slate-900/80 hover:border-slate-600/70 hover:bg-slate-900/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-3">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-800 text-xl">
                              {category.icon ?? '⭐'}
                            </span>
                            <div className="min-w-0">
                              <h3 className="text-lg font-semibold text-white">{category.name}</h3>
                              <p className="text-sm text-slate-400">
                                {category.description ?? t('userInterests.categoryDescriptionFallback')}
                              </p>
                            </div>
                          </div>
                        </div>

                        <span
                          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-white transition ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500'
                              : 'border-slate-700 bg-slate-900 text-slate-500'
                          }`}
                        >
                          <Check className={`h-4 w-4 ${isSelected ? 'opacity-100' : 'opacity-0'}`} />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {interestError ? (
              <p className="mt-4 text-sm text-amber-300">
                {interestError}
              </p>
            ) : null}
          </div>

          <div
            className={
              isModal
                ? 'rounded-[2rem] border border-slate-800/90 bg-slate-950/95 p-5 shadow-[0_24px_70px_rgba(2,6,23,0.35)] backdrop-blur-xl sm:p-6'
                : 'rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl'
            }
          >
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  title: t('userInterests.features.personalized.title'),
                  description: t('userInterests.features.personalized.description'),
                },
                {
                  title: t('userInterests.features.easyToChange.title'),
                  description: t('userInterests.features.easyToChange.description'),
                },
                {
                  title: t('userInterests.features.betterDiscovery.title'),
                  description: t('userInterests.features.betterDiscovery.description'),
                },
              ].map((item) => (
                <div key={item.title} className="rounded-3xl bg-slate-900/80 p-5 text-slate-300">
                  <h3 className="mb-2 font-semibold text-white">{item.title}</h3>
                  <p className="text-sm leading-6">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UserInterestSelection(props: UserInterestSelectionProps) {
  return <InterestSelectionContent {...props} />;
}
