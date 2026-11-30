import type { LanguageCode } from './types';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  recognitionLocale: string;
  synthesisLocale: string;
  yesHint: string;
  noHint: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'hi-IN', label: 'Hindi / Hinglish', nativeLabel: 'हिन्दी', recognitionLocale: 'hi-IN', synthesisLocale: 'hi-IN', yesHint: 'हाँ', noHint: 'नहीं' },
  { code: 'bho-IN', label: 'Bhojpuri', nativeLabel: 'भोजपुरी', recognitionLocale: 'hi-IN', synthesisLocale: 'hi-IN', yesHint: 'हँ', noHint: 'ना' },
  { code: 'bn-IN', label: 'Bengali', nativeLabel: 'বাংলা', recognitionLocale: 'bn-IN', synthesisLocale: 'bn-IN', yesHint: 'হ্যাঁ', noHint: 'না' },
  { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు', recognitionLocale: 'te-IN', synthesisLocale: 'te-IN', yesHint: 'అవును', noHint: 'కాదు' },
  { code: 'en-IN', label: 'English', nativeLabel: 'English', recognitionLocale: 'en-IN', synthesisLocale: 'en-IN', yesHint: 'yes', noHint: 'no' },
];

export function languageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0];
}
