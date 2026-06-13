import { ChangeEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit, Trash2, Clock, DollarSign, Upload } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useCategories } from '../hooks/useCategories';
import { BusinessService } from '../types';
import { formatDurationMinutes } from '../utils/duration';
import { getServiceImage } from '../utils/serviceImages';

const durationPresetOptions = ['30', '60', '90', '120', '43200', '86400'] as const;
type DurationPresetOption = (typeof durationPresetOptions)[number] | 'custom';

const durationPresetSet: ReadonlySet<string> = new Set(durationPresetOptions);

export default function ManageServicesPage() {
  const navigate = useNavigate();
  const { currentBusiness, addService, updateService, deleteService, t } = useAppContext();
  const { categories, isLoading: categoriesLoading, isError: categoriesHasError, refetchCategories } = useCategories();

  const tt = (key: string, fallback: string) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const [isAddingService, setIsAddingService] = useState(false);
  const [editingService, setEditingService] = useState<BusinessService | null>(null);

  const [durationOption, setDurationOption] = useState<DurationPresetOption>('60');
  const [customDuration, setCustomDuration] = useState<string>('60');

  const [formData, setFormData] = useState<{
    name: string;
    price: string;
    duration: string;
    categoryId: string;
    image?: string;
  }>({
    name: '',
    price: '',
    duration: '60',
    categoryId: '',
    image: '',
  });
  const [imageFileName, setImageFileName] = useState('');

  useEffect(() => {
    if (formData.categoryId) return;
    const firstActiveCategory = categories.find((category) => category.isActive !== false);
    if (firstActiveCategory?.id) {
      setFormData((prev) => ({ ...prev, categoryId: firstActiveCategory.id }));
    }
  }, [categories, formData.categoryId]);

  if (!currentBusiness) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
          <p className="text-slate-200">
            {tt('manageServices.noBusinessFound.message', 'Бизнес олдсонгүй. Эхлээд бизнесээ үүсгэнэ үү.')}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => navigate('/business')}
              className="rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              {tt('manageServices.noBusinessFound.dashboardButton', 'Бизнесийн самбар руу буцах')}
            </button>
            <button
              onClick={() => navigate('/business/create')}
              className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 font-semibold text-slate-200 hover:bg-slate-800/50"
            >
              {tt('manageServices.noBusinessFound.createButton', 'Байгууллага бүртгэх')}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const resetForm = () => {
    setIsAddingService(false);
    setEditingService(null);
    setDurationOption('60');
    setCustomDuration('60');
    setFormData({
      name: '',
      price: '',
      duration: '60',
      categoryId: '',
      image: '',
    });
    setImageFileName('');
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImageFileName(file.name);

    const preview = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.readAsDataURL(file);
    });

    setFormData((prev) => ({ ...prev, image: preview }));
  };

  const handleDurationPresetChange = (next: DurationPresetOption) => {
    setDurationOption(next);

    if (next === 'custom') {
      const nextCustom =
        customDuration && customDuration.trim().length > 0 ? customDuration : formData.duration || '60';
      setCustomDuration(nextCustom);
      setFormData((prev) => ({ ...prev, duration: nextCustom }));
      return;
    }

    setCustomDuration('');
    setFormData((prev) => ({ ...prev, duration: next }));
  };

  const applyDurationPresetFromNumber = (durationMinutes: number) => {
    const durationStr = String(durationMinutes);
    if (durationPresetSet.has(durationStr)) {
      setDurationOption(durationStr as DurationPresetOption);
      setCustomDuration('');
      return;
    }

    setDurationOption('custom');
    setCustomDuration(durationStr);
  };

  const handleAddService = () => {
    if (!formData.name || !formData.price || !formData.duration || !formData.categoryId) return;

    const payload: {
      name: string;
      price: number;
      duration: number;
      categoryId: string;
      image?: string;
    } = {
      name: formData.name,
      price: parseFloat(formData.price),
      duration: parseInt(formData.duration, 10),
      categoryId: formData.categoryId,
      image: formData.image || undefined,
    };

    addService(currentBusiness.id, payload as any);

    resetForm();
  };

  const handleEditService = (service: BusinessService) => {
    setEditingService(service);
    setIsAddingService(false);

    applyDurationPresetFromNumber(service.duration);

    setFormData({
      name: service.name,
      price: service.price.toString(),
      duration: service.duration.toString(),
      categoryId: typeof service.categoryId === 'string' ? service.categoryId : '',
      image: service.image || service.thumbnail || '',
    });
    setImageFileName('');
  };

  const handleUpdateService = () => {
    if (!editingService || !formData.name || !formData.price || !formData.duration || !formData.categoryId) return;

    updateService(editingService.id, {
      name: formData.name,
      price: parseFloat(formData.price),
      duration: parseInt(formData.duration, 10),
      image: formData.image || undefined,
      categoryId: formData.categoryId,
    });

    resetForm();
  };

  const handleDeleteService = (serviceId: string) => {
    const confirmText = tt('manageServices.confirm.delete', 'Энэ үйлчилгээг устгахдаа итгэлтэй юу?');
    if (window.confirm(confirmText)) {
      deleteService(serviceId);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-semibold text-white">
              {tt('manageServices.title', 'Үйлчилгээг удирдах')}
            </h1>
            <p className="mt-2 text-slate-400">
              {tt('manageServices.subtitle', '{{businessName}}-д зориулсан үйлчилгээ нэмэх, удирдах')
                .replace('{{businessName}}', currentBusiness.name)}
            </p>
          </div>

          <button
            onClick={() => {
              setIsAddingService(true);
              setEditingService(null);
              setDurationOption('60');
              setCustomDuration('60');
              setFormData({
                name: '',
                price: '',
                duration: '60',
                categoryId: categories.find((category) => category.isActive !== false)?.id ?? '',
                image: '',
              });
              setImageFileName('');
            }}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            {tt('manageServices.actions.addService', 'Үйлчилгээ нэмэх')}
          </button>
        </div>

        {(isAddingService || editingService) && (
          <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 shadow-glow shadow-slate-950/20 backdrop-blur-xl">
            <h2 className="mb-6 text-2xl font-semibold text-white">
              {editingService ? tt('manageServices.actions.editService', 'Үйлчилгээг засах') : tt('manageServices.actions.addNewService', 'Шинэ үйлчилгээ нэмэх')}
            </h2>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">
                  {tt('manageServices.form.serviceName', 'Үйлчилгээний нэр')}
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder={tt('manageServices.placeholders.serviceName', 'Ж: Бүтэн биеийн массаж')}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">
                  {tt('manageServices.form.category', 'Ангилал')}
                </label>
                <select
                  value={formData.categoryId}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      categoryId: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
                  disabled={categoriesLoading}
                >
                  <option value="">{categoriesLoading ? 'Ангилал ачаалж байна...' : 'Сонгох'}</option>
                  {categories
                    .filter((category) => category.isActive !== false)
                    .map((category) => (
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

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">
                  {tt('manageServices.form.price', 'Үнэ (₮)')}
                </label>
                <input
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData((prev) => ({ ...prev, price: e.target.value }))}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                  placeholder={tt('manageServices.placeholders.price', '50000')}
                  min="0"
                  step="1000"
                />
              </div>

              <div className="space-y-2 md:col-span-3">
                <label className="text-sm font-semibold text-slate-300">
                  {tt('manageServices.form.duration', 'Хугацаа')}
                </label>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <select
                      value={durationOption}
                      onChange={(e) => handleDurationPresetChange(e.target.value as DurationPresetOption)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                    >
                      <option value="30">{tt('manageServices.durationOptions.30', '30 мин')}</option>
                      <option value="60">{tt('manageServices.durationOptions.60', '1 цаг')}</option>
                      <option value="90">{tt('manageServices.durationOptions.90', '1.5 цаг')}</option>
                      <option value="120">{tt('manageServices.durationOptions.120', '2 цаг')}</option>
                      <option value="43200">{tt('manageServices.durationOptions.43200', '1 сар')}</option>
                      <option value="86400">{tt('manageServices.durationOptions.86400', '2 сар')}</option>
                      <option value="custom">{tt('manageServices.durationOptions.custom', 'Захиалгат')}</option>
                    </select>
                  </div>

                  {durationOption === 'custom' ? (
                    <div>
                      <input
                        type="number"
                        value={customDuration}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomDuration(val);
                          setFormData((prev) => ({ ...prev, duration: val }));
                        }}
                        className="w-full rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-white placeholder-slate-400 focus:border-emerald-400 focus:outline-none"
                        placeholder={tt('manageServices.placeholders.durationCustom', '60')}
                        min="15"
                        step="15"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900/40 px-2 py-2 text-sm text-slate-400">
                      {formatDurationMinutes(Number(formData.duration))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-white">
                    <Upload className="h-4 w-4 text-emerald-400" />
                    <label className="text-sm font-semibold">
                      {tt('manageServices.form.image', 'Үйлчилгээний зураг')}
                    </label>
                  </div>
                  <p className="text-sm text-slate-500">
                    {tt(
                      'manageServices.form.imageHelp',
                      'Нэг үндсэн зураг оруулж үйлчилгээний жагсаалт дээр харуулна.'
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    id="manage-service-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <label
                    htmlFor="manage-service-image"
                    className="inline-flex cursor-pointer items-center rounded-full border border-emerald-400/40 bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    {tt('manageServices.actions.chooseImage', 'Зураг сонгох')}
                  </label>
                  <p className="max-w-full break-all text-sm text-slate-400">
                    {imageFileName || tt('manageServices.form.noImageSelected', 'Файл сонгогдоогүй')}
                  </p>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-700 bg-slate-950/60">
                {formData.image ? (
                  <img
                    src={formData.image}
                    alt={tt('manageServices.form.imagePreview', 'Үйлчилгээний зураг')}
                    className="h-56 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-56 items-center justify-center px-4 text-center text-sm text-slate-500">
                    {tt('manageServices.form.noImage', 'Одоогоор зураг сонгогдоогүй байна.')}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-4">
              <button
                onClick={resetForm}
                className="rounded-full border border-slate-700 bg-slate-900/50 px-6 py-3 text-slate-300 hover:bg-slate-800/50"
              >
                {tt('manageServices.actions.cancel', 'Болих')}
              </button>
              <button
                onClick={editingService ? handleUpdateService : handleAddService}
                className="rounded-full bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
              >
                {editingService
                  ? tt('manageServices.actions.updateService', 'Үйлчилгээ шинэчлэх')
                  : tt('manageServices.actions.addService', 'Үйлчилгээ нэмэх')}
              </button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {currentBusiness.services.length === 0 ? (
            <div className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-8 text-center shadow-glow shadow-slate-950/20 backdrop-blur-xl">
              <p className="text-slate-400">
                {tt(
                  'manageServices.empty.noServices',
                  'Одоогоор үйлчилгээ нэмэгдээгүй байна. Эхлэхийн тулд "Үйлчилгээ нэмэх" дээр дарна уу.'
                )}
              </p>
            </div>
          ) : (
            currentBusiness.services.map((service) => (
              <div
                key={service.id}
                className="rounded-[2rem] border border-slate-800/90 bg-slate-950/85 p-6 shadow-glow shadow-slate-950/20 backdrop-blur-xl"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="h-16 w-16 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
                      <img
                        src={getServiceImage(service)}
                        alt={service.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-xl font-semibold text-white">{service.name}</h3>

                      <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-400">
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-4 w-4" />
                          ₮{service.price.toLocaleString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          {formatDurationMinutes(service.duration)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleEditService(service)}
                      className="rounded-lg border border-slate-700 bg-slate-900/50 p-2 text-slate-400 hover:bg-slate-800/50 hover:text-white"
                    >
                      <Edit className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteService(service.id)}
                      className="rounded-lg border border-red-700 bg-red-900/20 p-2 text-red-400 hover:bg-red-900/30 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
