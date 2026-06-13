import React, { ChangeEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  MapPin,
  Phone,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../context/AppContext';
import { useCategories } from '../hooks/useCategories';

const DEFAULT_IMAGE_PREVIEW =
  'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1200&q=80';

export default function CreateBusinessPage() {
  const navigate = useNavigate();
  const { addBusiness } = useAppContext();
  const { t } = useTranslation();
  const { categories, isLoading: categoriesLoading, isError: categoriesHasError, refetchCategories } = useCategories();

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    address: '',
    phone: '',
    description: '',
    employeesCount: '',
    googleMapsUrl: '',
    latitude: '',
    longitude: '',
    imageUrl: '',
  });

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const getToken = () =>
    window.localStorage.getItem('telfresh_auth_token') ||
    window.localStorage.getItem('telfresh_token');

  useEffect(() => {
    if (formData.category) return;
    const firstActiveCategory = categories.find((category) => category.isActive !== false);
    if (firstActiveCategory?.slug) {
      setFormData((prev) => ({ ...prev, category: firstActiveCategory.slug ?? '' }));
    }
  }, [categories, formData.category]);

  const categoryOptions = categories.filter((category) => category.isActive !== false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const employeesCountNum = Number(formData.employeesCount);
    const googleMapsUrl = formData.googleMapsUrl.trim();
    const latitudeInput = formData.latitude.trim();
    const longitudeInput = formData.longitude.trim();

    if (!formData.name || !formData.category || !formData.address || !formData.phone || !formData.employeesCount) {
      setError('Бүх шаардлагатай талбаруудыг бөглөнө үү.');
      return;
    }

    if (!Number.isInteger(employeesCountNum) || employeesCountNum <= 0) {
      setError('Ажилчдын тоо нь эерэг бүхэл тоо байх ёстой.');
      return;
    }

    const latitude = latitudeInput.length > 0 ? Number(latitudeInput.replace(',', '.')) : null;
    const longitude = longitudeInput.length > 0 ? Number(longitudeInput.replace(',', '.')) : null;

    if ((latitudeInput.length > 0 && !Number.isFinite(latitude)) || (longitudeInput.length > 0 && !Number.isFinite(longitude))) {
      setError('Latitude болон longitude нь зөв тоон утга байх ёстой.');
      return;
    }

    if ((latitudeInput.length > 0 || longitudeInput.length > 0) && (latitude === null || longitude === null)) {
      setError('Газрын зураг дээр харагдуулахын тулд координат оруулна уу.');
      return;
    }

    const token = getToken();
    if (!token) {
      setError('Нэвтрээгүй байна. Нэвтэрч бизнесээ үүсгэнэ үү.');
      navigate('/login', { state: { from: '/business/create' } });
      return;
    }

    try {
      setSubmitting(true);

      await addBusiness({
        name: formData.name,
        category: formData.category,
        address: formData.address,
        city: 'Ulaanbaatar',
        phone: formData.phone,
        description: formData.description,
        employeesCount: employeesCountNum,
        googleMapsUrl: googleMapsUrl || null,
        latitude,
        longitude,
        imageUrl: formData.imageUrl || null,
        services: [],
      });

      navigate('/business');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Бизнес үүсгэхэд алдаа гарлаа.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Зөвхөн зураг файл сонгоно уу.');
      event.target.value = '';
      return;
    }

    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        setFormData((prev) => ({ ...prev, imageUrl: result }));
      }
    };
    reader.onerror = () => {
      setError('Зургийг уншиж чадсангүй.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-semibold text-white">{t('createBusiness.title')}</h1>
          <p className="mt-4 text-slate-400">{t('createBusiness.subtitle')}</p>
        </div>

        {error ? (
          <div className="rounded-3xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-sm text-red-200">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <div className="mb-6 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="space-y-3">
                <p className="text-sm font-semibold text-slate-300">Бизнесийн зураг</p>
                <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/40 p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <div className="h-28 w-full max-w-[180px] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
                      <img
                        src={formData.imageUrl || DEFAULT_IMAGE_PREVIEW}
                        alt="Бизнесийн зураг preview"
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-slate-300">
                        <ImageIcon className="h-4 w-4 text-emerald-400" />
                        Зураг оруулах эсвэл URL ашиглах
                      </div>

                      <input
                        id="business-image-file"
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-full file:border-0 file:bg-emerald-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-slate-950 hover:file:bg-emerald-400"
                      />

                      <input
                        type="text"
                        value={formData.imageUrl}
                        onChange={(e) => handleChange('imageUrl', e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                        placeholder="Зургийн URL эсвэл file upload хийнэ үү"
                      />

                      {formData.imageUrl ? (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                          className="text-sm font-semibold text-emerald-300 hover:text-emerald-200"
                        >
                          Зургийг арилгах
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-800 bg-slate-900/30 p-5">
                <p className="text-sm font-semibold text-slate-300">Санамж</p>
                <ul className="mt-3 space-y-2 text-sm text-slate-400">
                  <li>• Зураг нь таны бизнесийн жагсаалт дээр харагдана.</li>
                  <li>• File upload хийвэл preview автоматаар шинэчлэгдэнэ.</li>
                  <li>• Хэрвээ файл сонгохгүй бол URL оруулж болно.</li>
                </ul>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <Building2 className="h-4 w-4 text-emerald-400" />
                  {t('createBusiness.fields.businessName')} *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder={t('createBusiness.placeholders.businessName')}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <Building2 className="h-4 w-4 text-emerald-400" />
                  {t('createBusiness.fields.category')} *
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => handleChange('category', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                  required
                  disabled={categoriesLoading}
                >
                  <option value="">{categoriesLoading ? 'Ангилал ачаалж байна...' : t('createBusiness.selectCategory')}</option>
                  {categoryOptions.map((category) => (
                    <option key={category.id} value={category.slug ?? category.name}>
                      {category.icon ? `${category.icon} ` : ''}
                      {category.name}
                    </option>
                  ))}
                </select>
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
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <MapPin className="h-4 w-4 text-emerald-400" />
                  {t('createBusiness.fields.address')} *
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder={t('createBusiness.placeholders.address')}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <Phone className="h-4 w-4 text-emerald-400" />
                  {t('createBusiness.fields.phone')} *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder={t('createBusiness.placeholders.phone')}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <Users className="h-4 w-4 text-emerald-400" />
                  {t('createBusiness.fields.employeesCount')} *
                </label>
                <input
                  type="number"
                  min={1}
                  value={formData.employeesCount}
                  onChange={(e) => handleChange('employeesCount', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder={t('createBusiness.placeholders.employeesCount')}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <LinkIcon className="h-4 w-4 text-emerald-400" />
                  {t('createBusiness.fields.googleMapsUrl')}
                </label>
                <input
                  type="url"
                  value={formData.googleMapsUrl}
                  onChange={(e) => handleChange('googleMapsUrl', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder={t('createBusiness.placeholders.googleMapsUrl')}
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <MapPin className="h-4 w-4 text-emerald-400" />
                  Latitude
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formData.latitude}
                  onChange={(e) => handleChange('latitude', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder="47.918"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <MapPin className="h-4 w-4 text-emerald-400" />
                  Longitude
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={formData.longitude}
                  onChange={(e) => handleChange('longitude', e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder="106.917"
                />
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
              Координат оруулбал business газрын зураг дээр marker болж харагдана. Координатгүй бол зөвхөн жагсаалтад харагдана.
            </div>

            <div className="mt-6 space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                <FileText className="h-4 w-4 text-emerald-400" />
                {t('createBusiness.fields.description')}
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                placeholder={t('createBusiness.placeholders.description')}
              />
            </div>
          </div>

          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-slate-300 hover:bg-slate-800/50"
            >
              {t('createBusiness.buttons.cancel')}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? t('createBusiness.buttons.creating') : t('createBusiness.buttons.createBusiness')}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
