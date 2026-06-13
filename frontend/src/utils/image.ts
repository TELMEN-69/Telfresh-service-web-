const DEFAULT_IMAGE_SRC = '/telfresh-default-image.svg';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizeBaseUrl(value: unknown): string {
  const defaultBase = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
  if (typeof value !== 'string') return defaultBase;

  const trimmed = value.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return defaultBase;

  const withProtocol = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed) ? trimmed : `http://${trimmed}`;

  try {
    return new URL(withProtocol).origin;
  } catch {
    return defaultBase;
  }
}

const API_BASE_ORIGIN = normalizeBaseUrl(process.env.REACT_APP_API_URL);

function isAbsoluteWebUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

function isSpecialProtocolUrl(value: string): boolean {
  return /^data:|^blob:/i.test(value);
}

function resolveRelativeImageSrc(value: string): string {
  const trimmed = value.trim();
  const browserBase = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';

  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }

  if (trimmed.startsWith('/uploads') || trimmed.startsWith('/media')) {
    return `${API_BASE_ORIGIN}${trimmed}`;
  }

  if (trimmed.startsWith('/')) {
    return `${browserBase}${trimmed}`;
  }

  if (trimmed.startsWith('./') || trimmed.startsWith('../')) {
    try {
      return new URL(trimmed, browserBase).toString();
    } catch {
      return browserBase;
    }
  }

  if (trimmed.includes('/') || /\.[a-z0-9]{2,6}($|\?)/i.test(trimmed)) {
    try {
      return new URL(trimmed, browserBase).toString();
    } catch {
      return browserBase;
    }
  }

  return browserBase;
}

export function isSafeImageSrc(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false;

  const trimmed = value.trim();
  if (trimmed === 'null' || trimmed === 'undefined') return false;

  if (isAbsoluteWebUrl(trimmed) || isSpecialProtocolUrl(trimmed)) return true;

  try {
    resolveImageSrc(trimmed);
    return true;
  } catch {
    return false;
  }
}

export function resolveImageSrc(value?: string | null, fallback: string = DEFAULT_IMAGE_SRC): string {
  if (!isNonEmptyString(value)) return fallback;

  const trimmed = value.trim();
  if (trimmed === 'null' || trimmed === 'undefined') return fallback;

  if (isAbsoluteWebUrl(trimmed) || isSpecialProtocolUrl(trimmed)) {
    try {
      return new URL(trimmed).toString();
    } catch {
      return fallback;
    }
  }

  try {
    return resolveRelativeImageSrc(trimmed);
  } catch {
    return fallback;
  }
}

export function getSafeImageSrc(value?: string | null, fallback: string = DEFAULT_IMAGE_SRC): string {
  return resolveImageSrc(value, fallback);
}

export const FALLBACK_IMAGE_SRC = DEFAULT_IMAGE_SRC;
