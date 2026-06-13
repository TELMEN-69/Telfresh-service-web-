import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { getUserInterests, setUserInterests } from '../services/authService';
import { useAppContext } from '../context/AppContext';

interface CategoryOption {
  id: string;
  name: string;
  description?: string;
  icon?: string;
}

export default function UserInterestsSetup() {
  const { user } = useAppContext();
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [savedCategoryIds, setSavedCategoryIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const loadInterests = async () => {
      try {
        setLoading(true);
        setErrorMessage(null);

        const [categoryResponse, userInterests] = await Promise.all([
          api.get<{ success: boolean; data: { categories: CategoryOption[] } }>(
            '/categories'
          ),
          getUserInterests(),
        ]);

        const fetchedCategories = categoryResponse.data?.data?.categories || [];
        setCategories(
          fetchedCategories.map((category) => ({
            ...category,
            icon: category.name?.charAt(0).toUpperCase() || '',
          }))
        );

        const interests = userInterests.map((item) => item.categoryId);
        setSelectedCategoryIds(interests);
        setSavedCategoryIds(interests);
      } catch (error: any) {
        console.error('Error loading interests:', error);
        setErrorMessage(
          error?.response?.data?.message ||
            'Unable to load categories and interests. Please refresh.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadInterests();
  }, [navigate, user]);

  const toggleCategory = (categoryId: string) => {
    setSelectedCategoryIds((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
    );
  };

  const hasChanges = useMemo(
    () =>
      selectedCategoryIds.length !== savedCategoryIds.length ||
      selectedCategoryIds.some((id) => !savedCategoryIds.includes(id)),
    [selectedCategoryIds, savedCategoryIds]
  );

  const handleSavePreferences = async () => {
    try {
      setSaving(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      await setUserInterests(selectedCategoryIds);
      setSavedCategoryIds(selectedCategoryIds);
      setSuccessMessage('Preferences saved successfully.');

      window.setTimeout(() => setSuccessMessage(null), 3000);
    } catch (error: any) {
      console.error('Failed to save preferences:', error);
      setErrorMessage(
        error?.response?.data?.message ||
          'Save failed. Please try again in a moment.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <div className="rounded-3xl border border-slate-800/90 bg-slate-900/90 p-8 text-center shadow-xl shadow-slate-950/30">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-emerald-400" />
          <p className="mt-4 text-slate-300">Loading categories and your preferences…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="inline-flex items-center gap-2 text-slate-400 hover:text-white transition"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Profile
              </button>
              <div>
                <p className="text-sm uppercase tracking-[0.35em] text-slate-400">Preferences</p>
                <h1 className="mt-3 text-3xl font-semibold text-white">Set your interests</h1>
                <p className="max-w-2xl text-slate-400">
                  Select your favorite categories so we can tailor recommendations just for you.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSavePreferences}
              disabled={!hasChanges || saving}
              className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Check className="mr-2 h-4 w-4" />
              )}
              Save Preferences
            </button>
          </div>

          {(errorMessage || successMessage) && (
            <div
              className={`mt-6 rounded-3xl border p-4 text-sm ${
                errorMessage
                  ? 'border-red-500/20 bg-red-500/10 text-red-200'
                  : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              <p>{errorMessage || successMessage}</p>
            </div>
          )}
        </div>

        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-semibold text-white">Choose your categories</h2>
              <p className="text-slate-400">
                Tap the chips below to select or remove interest categories.
              </p>
            </div>
            <p className="text-sm text-slate-500">
              {selectedCategoryIds.length} selected
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {categories.map((category) => {
              const isSelected = selectedCategoryIds.includes(category.id);

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => toggleCategory(category.id)}
                  className={`group h-full rounded-3xl border p-5 text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-emerald-500/70 bg-emerald-500/10 shadow-lg shadow-emerald-500/10'
                      : 'border-slate-800/70 bg-slate-900/80 hover:border-slate-600/80 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800 text-xl">
                        {category.icon || category.name.charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <h3 className="text-lg font-semibold text-white">
                          {category.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-400">
                          {category.description || 'Select this category for personalized results.'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full border text-slate-900 ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-slate-700 bg-slate-900 text-slate-500'
                      }`}
                    >
                      <Check className={`h-4 w-4 transition-opacity ${isSelected ? 'opacity-100' : 'opacity-0'}`} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
          <h3 className="text-xl font-semibold text-white mb-3">How this works</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl bg-slate-900/80 p-4 text-slate-300">
              <p className="font-semibold text-white mb-2">Personalized matches</p>
              <p className="text-sm leading-6">
                Your selections help us show services that fit your interests first.
              </p>
            </div>
            <div className="rounded-3xl bg-slate-900/80 p-4 text-slate-300">
              <p className="font-semibold text-white mb-2">Easy to update</p>
              <p className="text-sm leading-6">
                Change your preferences anytime and hit save to refresh recommendations.
              </p>
            </div>
            <div className="rounded-3xl bg-slate-900/80 p-4 text-slate-300">
              <p className="font-semibold text-white mb-2">Mobile friendly</p>
              <p className="text-sm leading-6">
                This layout is optimized for phones, tablets, and desktop screens.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
