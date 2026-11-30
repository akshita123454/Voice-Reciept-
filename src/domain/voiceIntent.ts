export type VoiceIntent = 'yes' | 'no' | 'unknown';

const YES_TERMS = new Set([
  'haan', 'han', 'ha', 'yes', 'yeah', 'yep', 'agree', 'agreed', 'correct', 'sahi', 'theek', 'thik',
  'हाँ', 'हां', 'हा', 'हँ', 'जी', 'सही', 'ठीक',
  'হ্যাঁ', 'হ্যা', 'জি', 'ঠিক', 'সঠিক',
  'అవును', 'అవునండి', 'సరే', 'సరి', 'ఒప్పుకుంటాను',
]);

const NO_TERMS = new Set([
  'nahi', 'nahin', 'na', 'no', 'nope', 'change', 'badlo', 'badalna', 'galat', 'wrong',
  'नहीं', 'नही', 'ना', 'बदलो', 'बदलना', 'गलत',
  'না', 'নয়', 'নয়', 'ভুল', 'বদল', 'বদলান',
  'కాదు', 'లేదు', 'వద్దు', 'తప్పు', 'మార్చు', 'మార్చాలి',
]);

function tokensOf(transcript: string): string[] {
  return transcript
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[“”"'`]/g, '')
    .split(/[\s,.;:!?।]+/u)
    .map((token) => token.trim())
    .filter(Boolean);
}

export function detectVoiceIntent(transcript: string): VoiceIntent {
  const tokens = tokensOf(transcript);
  const hasYes = tokens.some((token) => YES_TERMS.has(token));
  const hasNo = tokens.some((token) => NO_TERMS.has(token));
  if (hasYes === hasNo) return 'unknown';
  return hasYes ? 'yes' : 'no';
}
