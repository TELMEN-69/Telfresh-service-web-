import React, { ReactNode, createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import { User, Business, Booking, Service, Theme, UserInterestItem } from '../types';
import { fallbackServices } from '../data/fallbackServices';
import api, {
  serviceApi,
  authApi,
  supportRequestApi,
  bookingApi,
  businessApi,
  favoriteApi,
  userApi,
} from '../services/api';

const LOCAL_STORAGE_USER = 'telfresh_auth_user';
const LOCAL_STORAGE_USER_LEGACY = 'telfresh_user';
const LOCAL_STORAGE_BUSINESSES = 'telfresh_businesses';
const LOCAL_STORAGE_ACTIVE_BUSINESS_ID = 'telfresh_active_business_id';
const LOCAL_STORAGE_BOOKINGS = 'telfresh_bookings';
const LOCAL_STORAGE_LANGUAGE = 'telfresh_language';
const LOCAL_STORAGE_THEME = 'telfresh_theme';
const LOCAL_STORAGE_RECENTLY_VIEWED = 'telfresh_recently_viewed';
const LOCAL_STORAGE_BUSINESS_MODE_BECOME_REQUEST_LAST_SENT =
  'telfresh_business_mode_become_request_last_sent';
const LOCAL_STORAGE_INTEREST_ONBOARDING_DISMISSED_PREFIX = 'telfresh_interest_onboarding_dismissed_';

interface AppContextValue {
  user: User | null;
  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<User | null>;
  logout: () => void;
  signup: (name: string, email: string, password: string, role?: 'user' | 'businessman' | 'admin') => Promise<boolean>;
  authLoading: boolean;
  authError: string | null;

  isAdmin: boolean;
  isBusinessman: boolean;
  isUser: boolean;
  isBecomeBusinessmanApproved: boolean;

  language: 'en' | 'mn';
  setLanguage: (lang: 'en' | 'mn') => void;

  theme: Theme;
  toggleTheme: () => void;
  darkMode: boolean;

  currentBusiness: Business | null;
  activeBusinessId: string | null;
  setActiveBusinessId: (businessId: string | null) => void;
  businessesLoading: boolean;
  hasLoadedBusinesses: boolean;
  isBusinessMode: boolean;
  toggleBusinessMode: () => void;

  businesses: Business[];
  addBusiness: (business: Omit<Business, 'id'>) => Promise<void>;
  updateBusiness: (id: string, updates: Partial<Business>) => void;
  deleteBusiness: (id: string) => void;

  addService: (businessId: string, service: Omit<Service, 'id'>) => Promise<void>;
  updateService: (serviceId: string, updates: Partial<Service>) => Promise<void>;
  deleteService: (serviceId: string) => Promise<void>;

  getBusinessById: (id: string) => Business | undefined;

  bookings: Booking[];
  createBooking: (booking: Omit<Booking, 'id'>) => void;
  cancelBooking: (bookingId: string) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: Booking['status']) => void;
  getBookingsByUserId: (userId: string) => Booking[];
  getBookingsByBusinessId: (businessId: string) => Booking[];
  getBookingsForService: (serviceId: string, date: string) => Booking[];

  t: (key: string) => string;
  categories: string[];
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;

  services: Service[];
  favorites: Service[];
  toggleFavorite: (service: Service) => void;
  recentlyViewed: Service[];
  markRecentlyViewed: (service: Service) => void;
  recommendations: Service[];
  updateRecommendations: (services: Service[]) => void;
  userInterests: UserInterestItem[];
  refreshUserInterests: () => Promise<void>;
  shouldShowInterestOnboarding: boolean;
  dismissInterestOnboarding: () => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchLocation: string;
  setSearchLocation: (location: string) => void;
  searchTime: string;
  setSearchTime: (time: string) => void;
  searchResults: Service[];
  searchLoading: boolean;
  searchError: string;
  performSearch: (
    query: string,
    allServices?: Service[],
    options?: { location?: string; time?: string }
  ) => void;
  clearSearch: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const LOCAL_TOKEN_QUERY_PARAM = 'telfresh_token';
const LOCAL_THEME_QUERY_PARAM = 'telfresh_theme';

type InitialAuthSession = {
  user: User | null;
  token: string | null;
};

function decodeJwtPayload(
  token: string
): { id: string; email: string; role: User['role'] } | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;

    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded =
      base64 + (base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4)));

    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => `%${('00' + c.charCodeAt(0).toString(16)).slice(-2)}`)
        .join('')
    );

    const parsed = JSON.parse(json) as Partial<{ id: string; email: string; role: string }>;
    if (!parsed.id || !parsed.email || !parsed.role) return null;

    const allowedRoles: User['role'][] = ['user', 'businessman', 'admin'];
    if (!allowedRoles.includes(parsed.role as User['role'])) return null;

    return {
      id: String(parsed.id),
      email: String(parsed.email),
      role: parsed.role as User['role'],
    };
  } catch {
    return null;
  }
}

function getTokenFromQueryParam(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const token = params.get(LOCAL_TOKEN_QUERY_PARAM);
  return token && token.trim().length > 0 ? token : null;
}

function getThemeFromQueryParam(): Theme | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const theme = params.get(LOCAL_THEME_QUERY_PARAM);
  if (theme === 'light' || theme === 'dark') return theme;
  return null;
}

function getStoredActiveBusinessId(): string | null {
  if (typeof window === 'undefined') return null;

  const saved = window.localStorage.getItem(LOCAL_STORAGE_ACTIVE_BUSINESS_ID);
  return saved && saved.trim().length > 0 ? saved : null;
}

function userFromToken(token: string): User | null {
  const decoded = decodeJwtPayload(token);
  if (!decoded) return null;

  return {
    id: decoded.id,
    name: decoded.email.split('@')[0] || decoded.email,
    email: decoded.email,
    role: decoded.role,
  };
}

function getInitialAuthSession(): InitialAuthSession {
  if (typeof window === 'undefined') return { user: null, token: null };

  const savedToken =
    window.localStorage.getItem('telfresh_auth_token') ||
    window.localStorage.getItem('telfresh_token');
  const savedUserRaw =
    window.localStorage.getItem(LOCAL_STORAGE_USER) ||
    window.localStorage.getItem(LOCAL_STORAGE_USER_LEGACY);

  if (savedToken) {
    const savedUser = savedUserRaw ? (JSON.parse(savedUserRaw) as User) : null;
    return { user: savedUser ?? userFromToken(savedToken), token: savedToken };
  }

  const tokenFromQuery = getTokenFromQueryParam();
  if (tokenFromQuery) {
    const user = userFromToken(tokenFromQuery);
    if (user) {
      window.localStorage.setItem(LOCAL_STORAGE_USER, JSON.stringify(user));
      window.localStorage.setItem(LOCAL_STORAGE_USER_LEGACY, JSON.stringify(user));
      window.localStorage.setItem('telfresh_auth_token', tokenFromQuery);
      window.localStorage.setItem('telfresh_token', tokenFromQuery);
      return { user, token: tokenFromQuery };
    }
  }

  if (savedUserRaw) {
    try {
      const user = JSON.parse(savedUserRaw) as User;
      return { user, token: null };
    } catch {
      return { user: null, token: null };
    }
  }

  return { user: null, token: null };
}

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const initialAuthSession = useMemo(() => getInitialAuthSession(), []);
  const [user, setUserState] = useState<User | null>(() => initialAuthSession.user);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [language, setLanguageState] = useState<'en' | 'mn'>(() => {
    if (typeof window === 'undefined') return 'mn';
    const stored = window.localStorage.getItem(LOCAL_STORAGE_LANGUAGE);
    return stored === 'en' ? 'en' : 'mn';
  });

  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'dark';

    const themeFromQuery = getThemeFromQueryParam();
    if (themeFromQuery) return themeFromQuery;

    return (window.localStorage.getItem('telfresh_theme') as Theme) || 'dark';
  });

  const [isBusinessMode, setBusinessModeState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('telfresh_business_mode') === 'true';
  });

  const [businesses, setBusinesses] = useState<Business[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = window.localStorage.getItem(LOCAL_STORAGE_BUSINESSES);
    const parsed = saved ? (JSON.parse(saved) as Business[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  });

  const [activeBusinessId, setActiveBusinessIdState] = useState<string | null>(() => getStoredActiveBusinessId());

  const [businessesLoading, setBusinessesLoading] = useState<boolean>(false);
  const [hasLoadedBusinesses, setHasLoadedBusinesses] = useState<boolean>(false);

  const [categories] = useState<string[]>(['All', 'gym', 'spa', 'salon', 'repair', 'yoga', 'pilates']);

  const [bookings, setBookings] = useState<Booking[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = window.localStorage.getItem(LOCAL_STORAGE_BOOKINGS);
    return saved ? JSON.parse(saved) : [];
  });

  const [selectedCategory, setSelectedCategoryState] = useState('All');
  const [services, setServices] = useState<Service[]>(fallbackServices);
  const [favorites, setFavorites] = useState<Service[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Service[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = window.localStorage.getItem(LOCAL_STORAGE_RECENTLY_VIEWED);
    return saved ? (JSON.parse(saved) as Service[]) : [];
  });
  const [recommendations, setRecommendations] = useState<Service[]>([]);
  const [userInterests, setUserInterests] = useState<UserInterestItem[]>([]);
  const [shouldShowInterestOnboarding, setShouldShowInterestOnboarding] = useState(false);

  const [searchQuery, setSearchQueryState] = useState('');
  const [searchLocation, setSearchLocationState] = useState('');
  const [searchTime, setSearchTimeState] = useState('');
  const [searchResults, setSearchResults] = useState<Service[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');

  const userId = user?.id;
  const userRole = user?.role;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!userId || userRole !== 'user') {
      setFavorites([]);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const result = await favoriteApi.fetchMyServiceFavorites();
        if (cancelled) return;

        setFavorites(Array.isArray(result.favorites) ? result.favorites : []);
      } catch (e) {
        console.warn('Failed to fetch favorites:', e);
        if (!cancelled) setFavorites([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, userRole]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!userId || userRole !== 'user') {
      setUserInterests([]);
      setShouldShowInterestOnboarding(false);
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const interests = await userApi.getMyInterests();
        if (cancelled) return;

        setUserInterests(Array.isArray(interests) ? interests : []);

        const dismissedKey = `${LOCAL_STORAGE_INTEREST_ONBOARDING_DISMISSED_PREFIX}${userId}`;
        const wasDismissed = window.localStorage.getItem(dismissedKey) === 'true';
        setShouldShowInterestOnboarding(!wasDismissed && (!interests || interests.length === 0));
      } catch (error) {
        console.warn('Failed to fetch user interests:', error);
        if (!cancelled) {
          setUserInterests([]);
          setShouldShowInterestOnboarding(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, userRole]);

  const [isBecomeBusinessmanApproved, setIsBecomeBusinessmanApproved] = useState<boolean>(false);

  // Load existing businesses for the current businessman from backend (not only localStorage)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!userId || userRole !== 'businessman') {
      setBusinessesLoading(false);
      setHasLoadedBusinesses(userRole !== 'businessman');
      return;
    }

    let cancelled = false;
    setBusinessesLoading(true);
    setHasLoadedBusinesses(false);

    void (async () => {
      try {
        const myBusinesses = await businessApi.fetchMyBusinesses();
        if (cancelled) return;

        setBusinesses(Array.isArray(myBusinesses) ? myBusinesses : []);
      } catch (e) {
        console.warn('Failed to fetch my businesses:', e);
      } finally {
        if (!cancelled) {
          setBusinessesLoading(false);
          setHasLoadedBusinesses(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId, userRole]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!user || user.role !== 'businessman') return;

    const ownedBusinesses = businesses.filter((business) => String(business.ownerId) === String(user.id));
    if (ownedBusinesses.length === 0) {
      setActiveBusinessIdState(null);
      return;
    }

    const nextActive =
      ownedBusinesses.find((business) => business.id === activeBusinessId) ?? ownedBusinesses[0];

    if (nextActive) {
      setActiveBusinessIdState((prev) => (prev === nextActive.id ? prev : nextActive.id));
      window.localStorage.setItem(LOCAL_STORAGE_ACTIVE_BUSINESS_ID, nextActive.id);
    }
  }, [activeBusinessId, businesses, user]);

  // Persist to localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (user) {
      window.localStorage.setItem(LOCAL_STORAGE_USER, JSON.stringify(user));
      window.localStorage.setItem(LOCAL_STORAGE_USER_LEGACY, JSON.stringify(user)); // legacy compatibility
    } else {
      window.localStorage.removeItem(LOCAL_STORAGE_USER);
      window.localStorage.removeItem(LOCAL_STORAGE_USER_LEGACY);
    }
  }, [user]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCAL_STORAGE_LANGUAGE, language);
  }, [language]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    window.localStorage.setItem(LOCAL_STORAGE_THEME, theme);

    const root = document.documentElement;
    const body = document.body;
    const isDark = theme === 'dark';

    root.classList.toggle('dark', isDark);
    root.dataset.theme = theme;
    body.dataset.theme = theme;

    root.style.colorScheme = isDark ? 'dark' : 'light';
    body.style.colorScheme = isDark ? 'dark' : 'light';
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem('telfresh_business_mode', isBusinessMode.toString());
  }, [isBusinessMode]);

  // Business mode is now just a local UI preference.
  // Business-upgrade requests are submitted explicitly from the Settings page form.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!userId || userRole !== 'user') return;

    if (!isBusinessMode) {
      window.localStorage.removeItem(LOCAL_STORAGE_BUSINESS_MODE_BECOME_REQUEST_LAST_SENT);
    }
  }, [isBusinessMode, userId, userRole]);

  // Poll become_businessman request approval so business routes/pages unlock ONLY after admin approves.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!userId) {
      setIsBecomeBusinessmanApproved(false);
      return;
    }

    // If already businessman (DB + token may be stale, but UI gating will handle via this flag too)
    if (userRole === 'businessman') {
      setIsBecomeBusinessmanApproved(true);
      return;
    }

    if (userRole !== 'user') {
      setIsBecomeBusinessmanApproved(false);
      return;
    }

    let mounted = true;

    const load = async () => {
      try {
        const myRequests = await supportRequestApi.fetchMyRequests();
        if (!mounted) return;

        const hasApprovedBecomeBusinessman = myRequests.some(
          (r) => r.requestType === 'business_upgrade' && r.status === 'approved'
        );

        setIsBecomeBusinessmanApproved(hasApprovedBecomeBusinessman);

        if (hasApprovedBecomeBusinessman && userRole === 'user') {
          try {
            const refreshed = await authApi.refreshSession();
            if (!mounted) return;

            window.localStorage.setItem('telfresh_auth_user', JSON.stringify(refreshed.user));
            window.localStorage.setItem('telfresh_user', JSON.stringify(refreshed.user));
            window.localStorage.setItem('telfresh_auth_token', refreshed.token);
            window.localStorage.setItem('telfresh_token', refreshed.token);
            setUserState(refreshed.user);
          } catch (refreshError) {
            console.warn('Failed to refresh session after business upgrade approval:', refreshError);
          }
        }
      } catch {
        // keep previous value
      }
    };

    void load();

    const intervalId = window.setInterval(() => void load(), 8000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [userId, userRole]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCAL_STORAGE_BUSINESSES, JSON.stringify(businesses));
  }, [businesses]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCAL_STORAGE_BOOKINGS, JSON.stringify(bookings));
  }, [bookings]);

  // Keep bookings synced with backend (so BookingsPage renders real data)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!userId || userRole !== 'user') {
      setBookings([]);
      return;
    }

    let mounted = true;

    const normalizeBooking = (raw: any): Booking | null => {
      const service = raw?.service;
      const serviceId = raw?.serviceId ?? service?.id;
      if (!serviceId || typeof serviceId !== 'string') return null;

      const bookingDateRaw = raw?.bookingDate;
      const bookingDate =
        bookingDateRaw instanceof Date ? bookingDateRaw : bookingDateRaw ? new Date(bookingDateRaw) : null;

      const isValidBookingDate = !!bookingDate && !Number.isNaN(bookingDate.getTime());

      const date = isValidBookingDate
        ? `${bookingDate!.getFullYear()}-${String(bookingDate!.getMonth() + 1).padStart(2, '0')}-${String(bookingDate!.getDate()).padStart(2, '0')}`
        : raw?.date;

      const time = isValidBookingDate
        ? `${String(bookingDate!.getHours()).padStart(2, '0')}:${String(bookingDate!.getMinutes()).padStart(2, '0')}`
        : raw?.time;

      const businessId =
        raw?.businessId ??
        service?.locationId ??
        service?.location?.id;

      const rawStatus = raw?.status;

      const allowedStatuses: Booking['status'][] = ['pending', 'confirmed', 'completed', 'cancelled'];
      if (!allowedStatuses.includes(rawStatus as Booking['status'])) return null;

      const normalizedStatus = rawStatus as Booking['status'];

      return {
        ...(raw as Booking),
        id: String(raw?.id ?? ''),
        serviceId,
        businessId,
        date,
        time,
        customerNotes: raw?.customerNotes ?? raw?.notes ?? undefined,
        notes: raw?.notes ?? undefined,
        status: normalizedStatus,
      };
    };

    const fetchAndSetBookings = async () => {
      try {
        const items = await bookingApi.fetchUserBookings();
        if (!mounted) return;

        const normalized = Array.isArray(items)
          ? items.map(normalizeBooking).filter((b): b is Booking => Boolean(b))
          : [];

        setBookings(normalized);
      } catch (e) {
        console.warn('Failed to fetch user bookings:', e);
      }
    };

    void fetchAndSetBookings();

    const onRefresh = () => {
      void fetchAndSetBookings();
    };

    window.addEventListener('telfresh_bookings_updated', onRefresh);
    return () => {
      mounted = false;
      window.removeEventListener('telfresh_bookings_updated', onRefresh);
    };
  }, [userId, userRole]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(LOCAL_STORAGE_RECENTLY_VIEWED, JSON.stringify(recentlyViewed));
  }, [recentlyViewed]);

  // Fetch services on mount, fallback to demo data if API fails
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const fetchedServices = await serviceApi.fetchServices();
        if (fetchedServices && fetchedServices.length > 0) {
          setServices(fetchedServices);
        }
      } catch (error) {
        console.warn('API failed, using fallback demo data:', error);
        // Services already initialized with fallbackServices
      }
    };
    fetchServices();
  }, []);

  // Refetch services when admin approves/rejects so HomePage category sections update
  useEffect(() => {
    const handler = () => {
      const refetch = async () => {
        try {
          const fetchedServices = await serviceApi.fetchServices();
          if (fetchedServices && fetchedServices.length > 0) {
            setServices(fetchedServices);
          }
        } catch (error) {
          console.warn('API refetch failed:', error);
        }
      };

      void refetch();
    };

    window.addEventListener('telfresh_services_updated', handler);
    return () => window.removeEventListener('telfresh_services_updated', handler);
  }, []);

  const currentBusiness = useMemo(() => {
    if (!user) return null;
    const ownedBusinesses = businesses.filter(
      (business) => String(business.ownerId) === String(user.id) && business.id !== 'default-business'
    );

    if (ownedBusinesses.length === 0) return null;

    if (activeBusinessId) {
      const matched = ownedBusinesses.find((business) => business.id === activeBusinessId);
      if (matched) return matched;
    }

    return ownedBusinesses[0] ?? null;
  }, [activeBusinessId, businesses, user]);

  const createBooking = (bookingData: Omit<Booking, 'id'>) => {
    const newBooking: Booking = {
      ...bookingData,
      id: Date.now().toString(),
    };
    setBookings(prev => [...prev, newBooking]);
  };

  const cancelBooking = async (bookingId: string) => {
    if (!user) return;

    await bookingApi.cancelBooking(bookingId);
    const updated = await bookingApi.fetchUserBookings();
    setBookings(updated);
  };

  const updateBookingStatus = (bookingId: string, status: Booking['status']) => {
    setBookings(prev => prev.map(b => (b.id === bookingId ? { ...b, status } : b)));
  };

  const getBookingsForService = (serviceId: string, date: string) => {
    return bookings.filter(
      booking =>
        booking.serviceId === serviceId && booking.date === date && booking.status === 'confirmed'
    );
  };

  const getBusinessById = (id: string) => businesses.find(b => b.id === id);

  const getBookingsByUserId = (userId: string) => bookings.filter(b => b.userId === userId);

  const getBookingsByBusinessId = (businessId: string) => bookings.filter(b => b.businessId === businessId);

  const refreshUserInterests = useCallback(async () => {
    if (!userId || userRole !== 'user') {
      setUserInterests([]);
      setShouldShowInterestOnboarding(false);
      return;
    }

    try {
      const interests = await userApi.getMyInterests();
      const normalized = Array.isArray(interests) ? interests : [];
      setUserInterests(normalized);

      const dismissedKey = `${LOCAL_STORAGE_INTEREST_ONBOARDING_DISMISSED_PREFIX}${userId}`;
      const wasDismissed = window.localStorage.getItem(dismissedKey) === 'true';
      setShouldShowInterestOnboarding(!wasDismissed && normalized.length === 0);
    } catch (error) {
      console.warn('Failed to refresh user interests:', error);
    }
  }, [userId, userRole]);

  const dismissInterestOnboarding = useCallback(() => {
    if (typeof window === 'undefined' || !userId) return;

    const dismissedKey = `${LOCAL_STORAGE_INTEREST_ONBOARDING_DISMISSED_PREFIX}${userId}`;
    window.localStorage.setItem(dismissedKey, 'true');
    setShouldShowInterestOnboarding(false);
  }, [userId]);

  const login = async (email: string, password: string): Promise<User | null> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await authApi.login(email, password);
      setUserState(result.user);
      window.localStorage.setItem('telfresh_token', result.token);
      window.localStorage.setItem('telfresh_auth_token', result.token);
      window.localStorage.setItem('telfresh_auth_user', JSON.stringify(result.user));
      return result.user;
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Нэвтрэх амжилтгүй боллоо';
      setAuthError(message);
      return null;
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    setUserState(null);
    window.localStorage.removeItem('telfresh_token');
    window.localStorage.removeItem('telfresh_auth_token');
    window.localStorage.removeItem('telfresh_auth_user');
    window.localStorage.removeItem(LOCAL_STORAGE_USER_LEGACY);
  };

  const authRegister = authApi.register as (
    name: string,
    email: string,
    password: string,
    role?: string
  ) => Promise<{ user: User; token: string }>;

  const signup = async (name: string, email: string, password: string, role: 'user' | 'businessman' | 'admin' = 'user'): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await authRegister(name, email, password, role);
      setUserState(result.user);
      window.localStorage.setItem('telfresh_token', result.token);
      window.localStorage.setItem('telfresh_auth_token', result.token);
      window.localStorage.setItem('telfresh_auth_user', JSON.stringify(result.user));
      return true;
    } catch (error: any) {
      setAuthError(error.response?.data?.message || 'Бүртгэл амжилтгүй боллоо');
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const setLanguage = (lang: 'en' | 'mn') => {
    setLanguageState(lang);
    i18n.changeLanguage(lang);

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LOCAL_STORAGE_LANGUAGE, lang);
    }
  };

  const toggleTheme = () => {
    setThemeState(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const toggleBusinessMode = () => {
    setBusinessModeState((prev) => !prev);
  };

  const addBusiness = async (businessData: Omit<Business, 'id'>): Promise<void> => {
    const payload = {
      name: businessData.name,
      address: businessData.address ?? '',
      city: businessData.city ?? 'Ulaanbaatar',
      latitude: businessData.latitude ?? null,
      longitude: businessData.longitude ?? null,
      employeesCount: businessData.employeesCount ?? null,
      googleMapsUrl: businessData.googleMapsUrl ?? null,
      categorySlug: typeof businessData.category === 'string' ? businessData.category : undefined,
      category: typeof businessData.category === 'string' ? businessData.category : undefined,
    };

    const response = await api.post<any>('/locations', payload);
    const locationId: string | undefined = response?.data?.data?.location?.id;

    if (!locationId) {
      throw new Error('Failed to create location for business (missing locationId).');
    }

    if (user?.role === 'businessman') {
      const refreshedBusinesses = await businessApi.fetchMyBusinesses();
      setBusinesses(Array.isArray(refreshedBusinesses) ? refreshedBusinesses : []);
    } else {
      setBusinesses((prev) => {
        const nextBusiness: Business = {
          ...(businessData as any),
          id: locationId,
          ownerId: user?.id ?? '',
          services: businessData.services || [],
        };
        return [...prev, nextBusiness];
      });
    }
  };

  const updateBusiness = (id: string, updates: Partial<Business>) => {
    setBusinesses(prev => prev.map(b => (b.id === id ? { ...b, ...updates } : b)));
  };

  const deleteBusiness = (id: string) => {
    setBusinesses(prev => prev.filter(b => b.id !== id));
  };

  const addService = async (businessId: string, serviceData: Omit<Service, 'id'>): Promise<void> => {
    // Persist to backend (pending -> admin approves -> appears in /services)
    await serviceApi.createService(businessId, serviceData as any);

    // Refresh owned businesses so the dashboard reflects the new service immediately.
    if (user?.role === 'businessman') {
      const refreshedBusinesses = await businessApi.fetchMyBusinesses();
      setBusinesses(Array.isArray(refreshedBusinesses) ? refreshedBusinesses : []);
    }

    // Ask AppContext to refetch public approved services (won't include pending ones)
    window.dispatchEvent(new Event('telfresh_services_updated'));
  };

  const updateService = async (serviceId: string, updates: Partial<Service>): Promise<void> => {
    await serviceApi.updateService(serviceId, updates);

    if (user?.role === 'businessman') {
      const refreshedBusinesses = await businessApi.fetchMyBusinesses();
      setBusinesses(Array.isArray(refreshedBusinesses) ? refreshedBusinesses : []);
    }

    window.dispatchEvent(new Event('telfresh_services_updated'));
  };

  const deleteService = async (serviceId: string): Promise<void> => {
    await serviceApi.deleteService(serviceId);

    if (user?.role === 'businessman') {
      const refreshedBusinesses = await businessApi.fetchMyBusinesses();
      setBusinesses(Array.isArray(refreshedBusinesses) ? refreshedBusinesses : []);
    }

    window.dispatchEvent(new Event('telfresh_services_updated'));
  };

  const setSelectedCategory = (category: string) => {
    setSelectedCategoryState(category);
  };

  const setActiveBusinessId = useCallback(
    (businessId: string | null) => {
      setActiveBusinessIdState(businessId);
      if (typeof window === 'undefined') return;

      if (businessId) {
        window.localStorage.setItem(LOCAL_STORAGE_ACTIVE_BUSINESS_ID, businessId);
      } else {
        window.localStorage.removeItem(LOCAL_STORAGE_ACTIVE_BUSINESS_ID);
      }
    },
    []
  );

  const toggleFavorite = (service: Service) => {
    const exists = favorites.some((f) => f.id === service.id);

    // If not logged in: keep UI responsive, but backend favorites won't persist.
    if (!userId) {
      setFavorites((prev) => {
        return exists ? prev.filter((f) => f.id !== service.id) : [...prev, service];
      });
      return;
    }

    // Optimistic update
    setFavorites((prev) => {
      return exists ? prev.filter((f) => f.id !== service.id) : [...prev, service];
    });

    void (async () => {
      try {
        if (exists) {
          await favoriteApi.removeFavorite(service.id);
        } else {
          await favoriteApi.addFavorite(service.id);
        }

        const result = await favoriteApi.fetchMyServiceFavorites();
        setFavorites(Array.isArray(result.favorites) ? result.favorites : []);
      } catch (e) {
        console.warn('Failed to toggle favorite:', e);

        // Best effort resync
        try {
          const result = await favoriteApi.fetchMyServiceFavorites();
          setFavorites(Array.isArray(result.favorites) ? result.favorites : []);
        } catch {
          // keep optimistic state
        }
      }
    })();
  };

  const markRecentlyViewed = useCallback((service: Service) => {
    setRecentlyViewed((prev) => {
      const next = prev.filter((item) => item.id !== service.id);
      return [service, ...next].slice(0, 6);
    });
  }, []);

  const updateRecommendations = (services: Service[]) => {
    setRecommendations(services);
  };

  const performSearch = (
    query: string,
    allServicesParam?: Service[],
    options?: { location?: string; time?: string }
  ) => {
    const allServicesToSearch =
      Array.isArray(allServicesParam) && allServicesParam.length > 0 ? allServicesParam : services;

    setSearchQueryState(query);
    if (options?.location !== undefined) {
      setSearchLocationState(options.location);
    }
    if (options?.time !== undefined) {
      setSearchTimeState(options.time);
    }

    setSearchLoading(true);

    const lowerQuery = query.trim().toLowerCase();
    const lowerLocation = (options?.location ?? searchLocation).trim().toLowerCase();
    const timeQuery = (options?.time ?? searchTime).trim();

    const normalizeSearchValue = (value: unknown): string => {
      if (typeof value === 'string') return value.trim().toLowerCase();
      if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim().toLowerCase();
      if (value && typeof value === 'object' && 'name' in value) {
        const maybeName = (value as { name?: unknown }).name;
        if (typeof maybeName === 'string') return maybeName.trim().toLowerCase();
      }
      return '';
    };

    const includesSearchText = (value: unknown, searchText: string): boolean => {
      if (!searchText) return true;
      return normalizeSearchValue(value).includes(searchText);
    };

    const parseMinutes = (time: string): number | null => {
      const [hours, minutes] = time.split(':').map(Number);
      if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
      return hours * 60 + minutes;
    };

    const getWorkingHoursRangeMinutes = (
      workingHours?: Service['workingHours'],
    ): { start: number; end: number } | null => {
      if (!workingHours) return null;

      let startTime: string | undefined;
      let endTime: string | undefined;

      if (typeof workingHours === 'string') {
        const match = workingHours.match(/(\d{2}:\d{2}).*?(\d{2}:\d{2})/);
        startTime = match?.[1];
        endTime = match?.[2];
      } else {
        const firstEntry = Object.values(workingHours)[0];
        startTime = firstEntry?.open;
        endTime = firstEntry?.close;
      }

      if (!startTime || !endTime) return null;

      const start = parseMinutes(startTime);
      const end = parseMinutes(endTime);
      if (start === null || end === null) return null;

      return { start, end };
    };

    setTimeout(() => {
      const timeMinutes = timeQuery ? parseMinutes(timeQuery) : null;

      const results = allServicesToSearch.filter((service) => {
        const matchesQuery =
          !lowerQuery ||
          includesSearchText(service.name, lowerQuery) ||
          includesSearchText(service.title, lowerQuery) ||
          includesSearchText(service.description, lowerQuery) ||
          includesSearchText(service.category, lowerQuery) ||
          includesSearchText(service.address, lowerQuery) ||
          includesSearchText(service.location, lowerQuery) ||
          includesSearchText(service.district, lowerQuery);

        const matchesLocation =
          !lowerLocation ||
          includesSearchText(service.address, lowerLocation) ||
          includesSearchText(service.location, lowerLocation) ||
          includesSearchText(service.district, lowerLocation);

        const matchesTime = (() => {
          if (!timeMinutes) return true;
          const range = getWorkingHoursRangeMinutes(service.workingHours);
          if (!range) return true; // workingHours байхгүй үед үр дүнг алгасахгүй (0 үр дүн гарах эрсдэлээс сэргийлнэ)
          return timeMinutes >= range.start && timeMinutes <= range.end;
        })();

        return matchesQuery && matchesLocation && matchesTime;
      });

      setSearchResults(results);
      setSearchError(results.length === 0 ? 'Үйлчилгээ олдсонгүй.' : '');
      setSearchLoading(false);
    }, 300);
  };

  const clearSearch = () => {
    setSearchQueryState('');
    setSearchLocationState('');
    setSearchTimeState('');
    setSelectedCategoryState('All');
    setSearchResults([]);
    setSearchError('');
  };

  const { t: i18nT } = useTranslation();
  
  // Fallback t function that returns the key if i18n is not ready
  const t = (key: string) => {
    try {
      const result = i18nT(key);
      // Ensure t never returns false or non-string
      return (typeof result === 'string' ? result : key) || key;
    } catch {
      return key;
    }
  };

  const value: AppContextValue = {
    user,
    setUser: setUserState,
    login,
    logout,
    signup,
    authLoading,
    authError,
    isAdmin: user?.role === 'admin' || false,
    isBusinessman: user?.role === 'businessman' || false,
    isUser: user?.role === 'user' || false,
    isBecomeBusinessmanApproved,
    language,
    setLanguage,
    theme,
    toggleTheme,
    darkMode: theme === 'dark',
    isBusinessMode,
    toggleBusinessMode,
    businesses,
    currentBusiness,
    activeBusinessId,
    setActiveBusinessId,
    businessesLoading,
    hasLoadedBusinesses,
    addBusiness,
    updateBusiness,
    deleteBusiness,
    addService,
    updateService,
    deleteService,
    getBusinessById,
    bookings,
    createBooking,
    cancelBooking,
    updateBookingStatus,
    getBookingsByUserId,
    getBookingsByBusinessId,
    getBookingsForService,
    t,
    categories,
    selectedCategory,
    setSelectedCategory,
    favorites,
    toggleFavorite,
    recentlyViewed,
    markRecentlyViewed,
    services,
    recommendations,
    updateRecommendations,
    userInterests,
    refreshUserInterests,
    shouldShowInterestOnboarding,
    dismissInterestOnboarding,
    searchQuery,
    setSearchQuery: setSearchQueryState,
    searchLocation,
    setSearchLocation: setSearchLocationState,
    searchTime,
    setSearchTime: setSearchTimeState,
    searchResults,
    searchLoading,
    searchError,
    performSearch,
    clearSearch,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
