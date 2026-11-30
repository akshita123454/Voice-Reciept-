import { LANGUAGES } from '../domain/languages';
import type { LanguageCode } from '../domain/types';

interface LanguagePickerProps {
  value: LanguageCode;
  onChange: (language: LanguageCode) => void;
  centered?: boolean;
}

export function LanguagePicker({ value, onChange, centered = false }: LanguagePickerProps): JSX.Element {
  return (
    <div className={`language-picker ${centered ? 'centered' : ''}`} role="group" aria-label="Choose call language">
      <span>Call language</span>
      {LANGUAGES.map((language) => (
        <button
          type="button"
          key={language.code}
          className={value === language.code ? 'selected' : ''}
          onClick={() => onChange(language.code)}
          title={`${language.label} speech recognition`}
        >
          {language.nativeLabel}<small>{language.label === language.nativeLabel ? '' : language.label}</small>
        </button>
      ))}
    </div>
  );
}
