import enCommon from './en/common.json';

export type LocaleCode = 'en' | 'hi';
export type TranslationKey = keyof typeof enCommon;

const RESOURCES: Record<'en', Record<TranslationKey, string>> = {
  en: enCommon,
};

export function t(key: TranslationKey, _locale: LocaleCode = 'en'): string {
  return RESOURCES.en[key];
}

export { enCommon };
