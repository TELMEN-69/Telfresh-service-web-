import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, X } from 'lucide-react';

interface LocationSuggestInputProps {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  options: string[];
  clearLabel?: string;
}

interface LocationSuggestionItem {
  value: string;
  primary: string;
  secondary?: string;
}

function splitLocationLabel(value: string): LocationSuggestionItem {
  const trimmed = value.trim();
  if (!trimmed) {
    return { value: '', primary: '' };
  }

  const separators = [' • ', ' | ', ' / ', ' - ', ' — ', ', '];
  for (const separator of separators) {
    if (!trimmed.includes(separator)) continue;

    const [primary, ...rest] = trimmed.split(separator);
    const secondary = rest.join(separator).trim();

    if (primary.trim()) {
      return {
        value: trimmed,
        primary: primary.trim(),
        secondary: secondary || undefined,
      };
    }
  }

  return { value: trimmed, primary: trimmed };
}

export default function LocationSuggestInput({
  value,
  onChange,
  placeholder,
  options,
  clearLabel = 'Clear',
}: LocationSuggestInputProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const normalizedValue = value.trim().toLowerCase();

  const stringOptions = useMemo<string[]>(() => {
    return Array.from(
      new Set(
        (options as unknown[])
          .filter((opt): opt is string => typeof opt === 'string')
          .map((opt) => opt.trim())
          .filter((opt) => opt.length > 0),
      ),
    );
  }, [options]);

  const suggestions = useMemo<LocationSuggestionItem[]>(() => {
    const filtered = !normalizedValue
      ? stringOptions.slice(0, 6)
      : stringOptions.filter((opt) => opt.toLowerCase().includes(normalizedValue)).slice(0, 6);

    return filtered.map(splitLocationLabel);
  }, [normalizedValue, stringOptions]);

  useEffect(() => {
    if (!isOpen) return;

    const onDocPointerDown = (event: PointerEvent) => {
      const el = wrapperRef.current;
      if (!el) return;

      const target = event.target;
      if (target instanceof Node && !el.contains(target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', onDocPointerDown);
    return () => document.removeEventListener('pointerdown', onDocPointerDown);
  }, [isOpen]);


  const isSelected = value.trim().length > 0;

  return (
    <div
      ref={wrapperRef}
      className="relative min-h-14 flex-1"
      onMouseDown={() => setIsOpen(true)}
      onClick={() => setIsOpen(true)}
    >
      <div className="flex min-h-14 items-center gap-3 rounded-2xl border border-slate-700/80 bg-slate-950/90 px-4 transition focus-within:border-emerald-400/50 focus-within:ring-2 focus-within:ring-emerald-400/20">
        <MapPin className="h-4 w-4 shrink-0 text-emerald-300" />

        <div className="min-w-0 flex-1">
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            onFocus={() => setIsOpen(true)}
            className="w-full bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
            aria-label={placeholder}
          />
        </div>

        <div className="flex items-center gap-1">
          {isSelected ? (
            <button
              type="button"
              aria-label={clearLabel}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
                setIsOpen(true);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 text-slate-300 transition hover:border-emerald-400/40 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </div>
      </div>

      {isOpen ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950/95 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
          <div className="border-b border-slate-800/80 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.28em] text-emerald-300">Байршил сонгох</p>
            <p className="mt-1 text-sm text-slate-400">Ойролцоо байршлуудаас сонгоно уу</p>
          </div>

          <div className="max-h-72 overflow-auto p-2">
            {suggestions.length > 0 ? (
              suggestions.map((suggestion) => {
                const active = suggestion.value === value.trim();

                return (
                  <button
                    key={suggestion.value}
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onChange(suggestion.value);
                      setIsOpen(false);
                    }}
                    className={[
                      'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition',
                      active
                        ? 'border border-emerald-400/30 bg-emerald-400/10'
                        : 'border border-transparent hover:border-slate-700/80 hover:bg-slate-900/80',
                    ].join(' ')}
                  >
                    <span
                      className={[
                        'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                        active
                          ? 'border-emerald-400/30 bg-emerald-400/15 text-emerald-200'
                          : 'border-slate-800/80 bg-slate-900/80 text-slate-300',
                      ].join(' ')}
                    >
                      <MapPin className="h-4 w-4" />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-white">
                        {suggestion.primary}
                      </span>
                      {suggestion.secondary ? (
                        <span className="mt-0.5 block truncate text-xs text-slate-400">
                          {suggestion.secondary}
                        </span>
                      ) : null}
                    </span>

                    {active ? (
                      <span className="shrink-0 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
                        Сонгосон
                      </span>
                    ) : null}
                  </button>
                );
              })
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-800/80 px-4 py-5 text-sm text-slate-400">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800/80 bg-slate-900/80 text-slate-500">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <p className="font-medium text-slate-200">Санал байхгүй</p>
                  <p className="text-xs text-slate-500">Өөр түлхүүр үгээр хайж үзнэ үү</p>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
