const INDIC_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
  '౦': '0', '౧': '1', '౨': '2', '౩': '3', '౪': '4', '౫': '5', '౬': '6', '౭': '7', '౮': '8', '౯': '9',
};

const SPECIAL_VALUES: Record<string, number> = {
  'saade saat sau': 750,
  'sade saat sau': 750,
  'साढ़े सात सौ': 750,
  'साढे सात सौ': 750,
  'paune aath sau': 775,
  'पौने आठ सौ': 775,
  'dedh sau': 150,
  'डेढ़ सौ': 150,
  'dhai sau': 250,
  'ढाई सौ': 250,
};

const WORD_VALUES: Record<string, number> = {
  zero: 0, shunya: 0, 'शून्य': 0,
  ek: 1, one: 1, 'एक': 1,
  do: 2, two: 2, 'दो': 2,
  teen: 3, three: 3, 'तीन': 3,
  char: 4, chaar: 4, four: 4, 'चार': 4,
  paanch: 5, five: 5, 'पांच': 5,
  chhe: 6, cheh: 6, six: 6, 'छह': 6,
  saat: 7, seven: 7, 'सात': 7,
  aath: 8, eight: 8, 'आठ': 8,
  nau: 9, nine: 9, 'नौ': 9,
  das: 10, ten: 10, 'दस': 10,
  bees: 20, twenty: 20, 'बीस': 20,
  tees: 30, thirty: 30, 'तीस': 30,
  chalis: 40, chaalis: 40, forty: 40, 'चालीस': 40,
  pachaas: 50, fifty: 50, 'पचास': 50,
  saath: 60, sixty: 60, 'साठ': 60,
  sattar: 70, seventy: 70, 'सत्तर': 70,
  assi: 80, eighty: 80, 'अस्सी': 80,
  nabbe: 90, ninety: 90, 'नब्बे': 90,
  'শূন্য': 0, 'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'ছয়': 6, 'সাত': 7, 'আট': 8, 'নয়': 9,
  'দশ': 10, 'বিশ': 20, 'ত্রিশ': 30, 'চল্লিশ': 40, 'পঞ্চাশ': 50, 'ষাট': 60, 'সত্তর': 70, 'আশি': 80, 'নব্বই': 90,
  'సున్నా': 0, 'ఒకటి': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఆరు': 6, 'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9,
  'పది': 10, 'ఇరవై': 20, 'ముప్పై': 30, 'నలభై': 40, 'యాభై': 50, 'అరవై': 60, 'డెబ్బై': 70, 'ఎనభై': 80, 'తొంభై': 90,
};

const HUNDRED_WORDS = new Set(['sau', 'hundred', 'सौ', 'শো', 'শত', 'వంద']);
const THOUSAND_WORDS = new Set(['hazaar', 'hazar', 'thousand', 'हज़ार', 'हजार', 'হাজার', 'వెయ్యి']);

export function normalizeDigits(input: string): string {
  return input.replace(/[०-९০-৯౦-౯]/g, (digit) => INDIC_DIGITS[digit]);
}

export function parseIndianNumber(input: string): number | null {
  const normalized = normalizeDigits(input)
    .toLowerCase()
    .replace(/([0-9]),(?=[0-9])/g, '$1')
    .replace(/[₹,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const directNumber = normalized.match(/\b\d+(?:\.\d+)?\b/);
  if (directNumber) return Number(directNumber[0]);

  for (const [phrase, value] of Object.entries(SPECIAL_VALUES)) {
    if (normalized.includes(phrase)) return value;
  }

  const tokens = normalized.replace(/[^a-z\u0900-\u097f\u0980-\u09ff\u0c00-\u0c7f\s]/g, ' ').split(/\s+/);
  let total = 0;
  let current = 0;
  let found = false;

  for (const token of tokens) {
    if (token in WORD_VALUES) {
      current += WORD_VALUES[token];
      found = true;
    } else if (HUNDRED_WORDS.has(token)) {
      current = (current || 1) * 100;
      found = true;
    } else if (THOUSAND_WORDS.has(token)) {
      total += (current || 1) * 1000;
      current = 0;
      found = true;
    } else if (found) {
      break;
    }
  }

  return found ? total + current : null;
}

export function numberCandidates(input: string): number[] {
  const normalized = normalizeDigits(input).replace(/,/g, ' ');
  const candidates = new Set<number>();
  const digitMatches = normalized.match(/\d+(?:\.\d+)?/g) ?? [];
  digitMatches.forEach((value) => candidates.add(Number(value)));

  const words = normalized.split(/[.;,]|(?:rupaye|rupees?|rs|₹|টাকা|রুপি|রুপির|రూపాయలు|రూపాయల|ghante?|hours?|घंटे?|ঘণ্টা|గంటలు|din|days?|দিন|రోజులు)/giu);
  words.forEach((part) => {
    const value = parseIndianNumber(part);
    if (value !== null) candidates.add(value);
  });

  return [...candidates];
}

export function speakDigits(value: number): string {
  return String(value).split('').join('-');
}
