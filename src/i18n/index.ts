import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { fr } from './fr';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof fr };
  }
}

void i18n.use(initReactI18next).init({
  lng: 'fr',
  fallbackLng: 'fr',
  resources: { fr: { translation: fr } },
  interpolation: { escapeValue: false }, // React échappe déjà le texte.
});
