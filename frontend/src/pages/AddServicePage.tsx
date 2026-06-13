import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, List, UploadCloud } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useCategories } from '../hooks/useCategories';
import { Service } from '../types';

export default function AddServicePage() {
  const navigate = useNavigate();
  const { currentBusiness, addService, t } = useAppContext();
  const { categories, isLoading: categoriesLoading, isError: categoriesHasError, refetchCategories } = useCategories();


  const tt = useMemo(
    () => (key: string, fallback: string) => {
      const val = t(key);
      return val === key ? fallback : val;
    },
    [t]
  );

  const [formData, setFormData] = useState<Omit<Service, 'id'>>({
    name: '',
    description: '',
    category: '',
    price: 0,
    duration: 60,
    image: '',
    photos: [],
    amenities: [],
    workingHours: '09:00 - 21:00',
    location: '',
    address: '',
    status: 'active',
  });

  const [amenityInput, setAmenityInput] = useState('');
  const [durationOption, setDurationOption] = useState<'30' | '60' | '90' | '120' | '43200' | '86400' | 'custom'>('60');
  const [customDuration, setCustomDuration] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('21:00');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  const [photoFileCount, setPhotoFileCount] = useState(0);

  useEffect(() => {
    if (formData.category) return;
    const firstActiveCategory = categories.find((category) => category.isActive !== false);
    if (firstActiveCategory?.id) {
      setFormData((prev) => ({ ...prev, category: firstActiveCategory.id }));
    }
  }, [categories, formData.category]);

  const validateForm = () => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = tt('addService.errors.serviceNameRequired', 'Үйлчилгээний нэр заавал шаардлагатай.');
    }
    if (!formData.description.trim()) {
      errors.description = tt('addService.errors.descriptionRequired', 'Тайлбар заавал шаардлагатай.');
    }
    if (formData.price <= 0) {
      errors.price = tt('addService.errors.priceGreaterThanZero', 'Үнэ 0-оос их байх ёстой.');
    }
    if (formData.duration <= 0) {
      errors.duration = tt('addService.errors.durationGreaterThanZero', 'Хугацаа 0-оос их байх ёстой.');
    }
    if (!formData.location.trim()) {
      errors.location = tt('addService.errors.locationRequired', 'Байршил заавал шаардлагатай.');
    }
    if (!formData.address.trim()) {
      errors.address = tt('addService.errors.addressRequired', 'Бизнесийн хаяг заавал шаардлагатай.');
    }
    if (startTime >= endTime) {
      errors.workingHours = tt(
        'addService.errors.startBeforeEnd',
        'Эхлэх цаг нь дуусах цагаас өмнө байх ёстой.'
      );
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const isFormValid =
    formData.name.trim().length > 0 &&
    formData.description.trim().length > 0 &&
    formData.price > 0 &&
    formData.duration > 0 &&
    formData.location.trim().length > 0 &&
    formData.address.trim().length > 0 &&
    startTime < endTime;

  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList) return;

    const files = Array.from(fileList) as File[];
    setPhotoFileCount(files.length);

    const previews = await Promise.all(
      files.map(
        file =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
          })
      )
    );

    setFormData(prev => ({
      ...prev,
      photos: previews,
      image: previews[0] || prev.image,
    }));
  };

  const addAmenity = () => {
    if (!amenityInput.trim()) return;
    setFormData(prev => ({
      ...prev,
      amenities: [...(prev.amenities || []), amenityInput.trim()],
    }));
    setAmenityInput('');
  };

  const removeAmenity = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities?.filter(item => item !== amenity) || [],
    }));
  };

  const handleSubmit = async () => {
    if (!formData.category) {
      setSubmitError('Ангилал сонгоно уу.');
      return;
    }
    if (!currentBusiness) return;
    setSubmitError('');
    setSubmitSuccess('');

    if (!validateForm()) {
      setSubmitError(
        tt('addService.errors.fixHighlightedFields', 'Үргэлжлүүлэхийн өмнө тодруулсан талбаруудаа засна уу.')
      );
      return;
    }

    try {
      await addService(currentBusiness.id, {
        name: formData.name,
        description: formData.description,
        categoryId: formData.category,
        price: formData.price,
        duration: formData.duration,
        image: formData.image,
        photos: formData.photos,
        amenities: formData.amenities,
        workingHours: `${startTime} - ${endTime}`,
        location: formData.location,
        address: formData.address,
        status: formData.status,
      });

      setSubmitSuccess(tt('addService.submitSuccess', 'Үйлчилгээ амжилттай нэмэгдлээ.'));
      setTimeout(() => navigate('/business'), 500);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Үйлчилгээ нэмэхэд алдаа гарлаа';
      setSubmitError(message);
    }
  };

  if (!currentBusiness) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-16">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl max-w-2xl">
          <h1 className="text-2xl font-semibold text-white">{tt('addService.noBusinessSelected.title', 'Бизнес сонгогдоогүй байна')}</h1>
          <p className="mt-3 text-slate-400">
            {tt(
              'addService.noBusinessSelected.description',
              'Үйлчилгээ нэмэхийн өмнө байгууллагаа сонгоно уу эсвэл эхлээд байгууллагын мэдээллээ бүртгэнэ үү.'
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => navigate('/business')}
              className="rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              {tt('addService.noBusinessSelected.returnButton', 'Бизнесийн самбар руу буцах')}
            </button>
            <button
              onClick={() => navigate('/business/create')}
              className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 font-semibold text-slate-200 hover:bg-slate-800/50"
            >
              {tt('addService.noBusinessSelected.setupButton', 'Байгууллага бүртгэх')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const photoSelectedText =
    photoFileCount > 0
      ? tt('addService.photos.selectedFiles', '{{count}} зураг сонгогдсон').replace(
          '{{count}}',
          String(photoFileCount)
        )
      : tt('addService.photos.noFilesSelected', 'Файл сонгогдоогүй байна');

  return (
    <div className="min-h-screen bg-slate-950 py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-4xl font-semibold text-white">{tt('addService.title', 'Үйлчилгээ нэмэх')}</h1>
            <p className="mt-2 text-slate-400">
              {tt('addService.subtitle', '{{businessName}}-д зориулсан шинэ үйлчилгээний саналыг нэмээрэй.').replace(
                '{{businessName}}',
                currentBusiness.name
              )}
            </p>
          </div>
          <button
            onClick={() => navigate('/business')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/50 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-400"
          >
            <ArrowLeft className="h-4 w-4" />
            {tt('addService.backToDashboard', 'Бизнесийн самбар руу буцах')}
          </button>
        </div>

        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <div>
                <label className="text-sm font-semibold text-slate-300">{tt('addService.form.serviceName', 'Үйлчилгээний нэр')}</label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="mt-2 w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                  placeholder={tt('addService.placeholders.serviceNamePlaceholder', 'Бүтэн биеийн массаж')}
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-300">{tt('addService.form.description', 'Тайлбар')}</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="mt-2 min-h-[140px] w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                  placeholder={tt(
                    'addService.placeholders.descriptionPlaceholder',
                    'Үйлчилгээг тайлбарлаад яагаад үйлчлүүлэгчид дуртай болохыг хэл.'
                  )}
                />
                {formErrors.description && <p className="mt-2 text-sm text-red-400">{formErrors.description}</p>}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-slate-300">{tt('addService.form.category', 'Ангилал')}</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="mt-2 w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                    disabled={categoriesLoading}
                  >
                    <option value="">{categoriesLoading ? 'Ангилал ачаалж байна...' : tt('createBusiness.selectCategory', 'Сонгох')}</option>
                    {categories.filter((category) => category.isActive !== false).map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.icon ? `${category.icon} ` : ''}
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {categoriesHasError ? (
                    <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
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

                <div>
                  <label className="text-sm font-semibold text-slate-300">{tt('addService.form.status', 'Төлөв')}</label>
                  <div className="mt-2 flex items-center gap-3 rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, status: 'active' }))}
                      className={`${
                        formData.status === 'active'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-950 text-slate-300'
                      } flex-1 rounded-full px-4 py-2 text-sm font-semibold transition`}
                    >
                      {tt('addService.statuses.active', 'Идэвхтэй')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, status: 'inactive' }))}
                      className={`${
                        formData.status === 'inactive'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-950 text-slate-300'
                      } flex-1 rounded-full px-4 py-2 text-sm font-semibold transition`}
                    >
                      {tt('addService.statuses.inactive', 'Идэвхгүй')}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-3">
                <div>
                  <label className="text-sm font-semibold text-slate-300">{tt('addService.form.price', 'Үнэ (₮)')}</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: Number(e.target.value) }))}
                    className="mt-2 w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                    placeholder="150000"
                  />
                  {formErrors.price && <p className="mt-2 text-sm text-red-400">{formErrors.price}</p>}
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-300">{tt('addService.form.duration', 'Хугацаа')}</label>
                  <div className="mt-2 space-y-3">
                    <select
                      value={durationOption}
                      onChange={(e) => {
                        const value = e.target.value as typeof durationOption;
                        setDurationOption(value);
                        if (value !== 'custom') {
                          setFormData(prev => ({ ...prev, duration: Number(value) }));
                          setCustomDuration('');
                        } else {
                          setFormData(prev => ({ ...prev, duration: 0 }));
                        }
                      }}
                      className="w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                    >
                      <option value="30">{tt('addService.durationOptions.30', '30 мин')}</option>
                      <option value="60">{tt('addService.durationOptions.60', '1 цаг')}</option>
                      <option value="90">{tt('addService.durationOptions.90', '1.5 цаг')}</option>
                      <option value="120">{tt('addService.durationOptions.120', '2 цаг')}</option>
                      <option value="43200">{tt('addService.durationOptions.43200', '1 сар')}</option>
                      <option value="86400">{tt('addService.durationOptions.86400', '2 сар')}</option>
                      <option value="custom">{tt('addService.durationOptions.custom', 'Захиалгат')}</option>
                    </select>
                    {durationOption === 'custom' ? (
                      <input
                        type="number"
                        min="15"
                        step="15"
                        value={customDuration}
                        onChange={(e) => {
                          setCustomDuration(e.target.value);
                          setFormData(prev => ({ ...prev, duration: Number(e.target.value) }));
                        }}
                        className="w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                        placeholder={tt('addService.placeholders.durationCustomPlaceholder', 'Минут дахь хугацааг оруулна уу')}
                      />
                    ) : null}
                    {formErrors.duration && <p className="mt-2 text-sm text-red-400">{formErrors.duration}</p>}
                  </div>
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-300">{tt('addService.form.location', 'Байршил')}</label>
                  <input
                    value={formData.location}
                    onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="mt-2 w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                    placeholder={tt('addService.placeholders.locationPlaceholder', 'Улаанбаатар, Сүхбаатар')}
                  />
                  {formErrors.location && <p className="mt-2 text-sm text-red-400">{formErrors.location}</p>}
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="text-sm font-semibold text-slate-300">{tt('addService.form.workingHours', 'Ажиллах цаг')}</label>
                  <div className="mt-2 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-xs uppercase tracking-[0.16em] text-slate-500">
                        {tt('addService.form.start', 'Эхлэх')}
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="mt-2 w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase tracking-[0.16em] text-slate-500">
                        {tt('addService.form.end', 'Дуусах')}
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="mt-2 w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                      />
                    </div>
                  </div>
                  {formErrors.workingHours && <p className="mt-2 text-sm text-red-400">{formErrors.workingHours}</p>}
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-300">{tt('addService.form.businessAddress', 'Бизнесийн хаяг')}</label>
                  <input
                    value={formData.address}
                    onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    className="mt-2 w-full rounded-3xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                    placeholder={tt('addService.placeholders.businessAddressPlaceholder', 'Сүхбаатар дүүрэг')}
                  />
                  {formErrors.address && <p className="mt-2 text-sm text-red-400">{formErrors.address}</p>}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/70 p-6">
                <div className="flex items-center gap-3 text-white mb-4">
                  <UploadCloud className="h-5 w-5 text-emerald-400" />
                  <div>
                    <p className="font-semibold">{tt('addService.photos.photosTitle', 'Үйлчилгээний зураг')}</p>
                    <p className="text-sm text-slate-400">
                      {tt('addService.photos.photosDescription', 'Туршлагыг харуулсан зургуудыг байршуулна уу.')}
                    </p>
                  </div>
                </div>

                <input
                  id="service-photos"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="service-photos"
                    className="rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer select-none"
                  >
                    {tt('addService.photos.chooseFiles', 'Зураг сонгох')}
                  </label>
                  <p className="text-sm text-slate-400 truncate">{photoSelectedText}</p>
                </div>

                {formData.photos?.length ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {formData.photos.map((photo, index) => (
                      <img
                        key={index}
                        src={photo}
                        alt={tt('addService.photos.previewAlt', 'Үйлчилгээний зурагны урьдчилсан харагдац {{index}}').replace(
                          '{{index}}',
                          String(index + 1)
                        )}
                        className="h-40 w-full rounded-3xl object-cover"
                      />
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="rounded-[2rem] border border-slate-800/90 bg-slate-900/70 p-6">
                <div className="flex items-center gap-3 text-white mb-4">
                  <List className="h-5 w-5 text-emerald-400" />
                  <div>
                    <p className="font-semibold">{tt('addService.amenities.amenitiesTitle', 'Давуу талууд')}</p>
                    <p className="text-sm text-slate-400">
                      {tt('addService.amenities.amenitiesDescription', 'Үйлчилгээний карт дээр үйлчлүүлэгчид харах боломжуудыг нэмнэ үү.')}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <input
                    value={amenityInput}
                    onChange={(e) => setAmenityInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addAmenity())}
                    className="flex-1 rounded-3xl border border-slate-700 bg-slate-950/50 px-4 py-3 text-white focus:border-emerald-400 focus:outline-none"
                    placeholder={tt('addService.placeholders.amenitiesPlaceholder', 'Ж: Чөлөөт Wi‑Fi')}
                  />
                  <button
                    onClick={addAmenity}
                    className="rounded-full bg-emerald-500 px-5 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    {tt('addService.amenities.addAmenity', 'Нэмэх')}
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {formData.amenities?.map(amenity => (
                    <button
                      type="button"
                      key={amenity}
                      onClick={() => removeAmenity(amenity)}
                      className="rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm text-slate-200 transition hover:border-emerald-400"
                    >
                      {amenity} ×
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => navigate('/business')}
                  className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-slate-300 hover:bg-slate-800/50"
                >
                  {tt('addService.actions.cancel', 'Болих')}
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={!isFormValid}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="h-4 w-4" />
                  {tt('addService.actions.saveService', 'Үйлчилгээг хадгалах')}
                </button>
              </div>
              {submitError ? (
                <p className="rounded-3xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{submitError}</p>
              ) : null}
              {submitSuccess ? (
                <p className="rounded-3xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{submitSuccess}</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
