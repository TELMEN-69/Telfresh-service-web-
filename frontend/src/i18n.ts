import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from './locales/en/common.json';
import mnCommon from './locales/mn/common.json';

const storedLanguage =
  typeof window !== 'undefined' ? window.localStorage.getItem('telfresh_language') : null;
const initialLanguage = storedLanguage === 'en' || storedLanguage === 'mn' ? storedLanguage : 'mn';

i18n.use(initReactI18next).init({
  resources: {
    en: { common: enCommon },
    mn: { common: mnCommon },
  },
  lng: initialLanguage,
  fallbackLng: 'mn',
  supportedLngs: ['en', 'mn'],
  nonExplicitSupportedLngs: false,
  ns: ['common'],
  defaultNS: 'common',
  returnObjects: false,
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
