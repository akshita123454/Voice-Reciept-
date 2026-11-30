import { numberCandidates, parseIndianNumber } from './indianNumberParser';
import type { Agreement, AgreementFieldKey, FieldEvidence, LanguageCode } from './types';
import { EMPTY_AGREEMENT } from './types';

const WEEKDAYS = [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
  'somvar', 'mangalvar', 'budhvar', 'guruvaar', 'shukravar', 'shanivar', 'ravivar',
  'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार', 'रविवार',
  'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার', 'রবিবার',
  'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం', 'ఆదివారం',
].join('|');

const SPOKEN_NUMBER = '(?:₹\\s*)?(?:\\d[\\d,]*(?:\\.\\d+)?|[\\p{L}\\p{M}]+(?:\\s+[\\p{L}\\p{M}]+){0,4})';
const CURRENCY = 'rupaye|rupees?|rs|रुपये|रुपया|টাকা|রুপি|రూపాయలు|రూపాయలు';
const DAILY = 'roz|daily|per day|रोज|प्रतिदिन|প্রতিদিন|দৈনিক|రోజుకు|రోజువారీ';

type MutableAgreement = Agreement & { evidence: Partial<Record<AgreementFieldKey, FieldEvidence>> };

function clean(value: string): string {
  return value.trim().replace(/^[,.;:।\s]+|[,.;:।\s]+$/g, '').replace(/\s+/g, ' ');
}

function titleCase(value: string): string {
  return value.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function put(
  agreement: MutableAgreement,
  key: AgreementFieldKey,
  value: string | number,
  sourceText: string,
  confidence = 0.88,
): void {
  (agreement[key] as string | number | null) = value;
  agreement.evidence[key] = { confidence, sourceText: clean(sourceText), confirmed: false };
}

function matchValue(text: string, expressions: RegExp[]): { whole: string; value: string } | null {
  for (const expression of expressions) {
    const match = text.match(expression);
    if (match?.[1]) return { whole: match[0], value: clean(match[1]) };
  }
  return null;
}

function lastNumber(value: string): number | null {
  const candidates = numberCandidates(value);
  return candidates[candidates.length - 1] ?? parseIndianNumber(value);
}

function numberBeforeUnit(text: string, units: string): { source: string; value: number } | null {
  const match = text.match(new RegExp(`([^,.;।]{1,55})\\s*(?:${units})`, 'iu'));
  if (!match?.[1]) return null;
  const value = lastNumber(match[1]);
  return value === null ? null : { source: match[0], value };
}

function numberNearKeyword(text: string, keywords: string): { source: string; value: number } | null {
  const after = text.match(new RegExp(`(?:${keywords})(?:\\s+(?:rate|दर|রেট|రేటు))?(?:\\s*(?:is|hai|है|बा|:))?\\s*(${SPOKEN_NUMBER})`, 'iu'));
  if (after?.[1]) {
    const value = parseIndianNumber(after[1]);
    if (value !== null) return { source: after[0], value };
  }
  const before = text.match(new RegExp(`(${SPOKEN_NUMBER})(?:\\s*(?:${CURRENCY}))?(?:\\s+(?:per|का|की|প্রতি|కు))?\\s*(?:${keywords})`, 'iu'));
  if (before?.[1]) {
    const value = lastNumber(before[1]);
    if (value !== null) return { source: before[0], value };
  }
  return null;
}

function dailyRateFrom(text: string): { source: string; value: number } | null {
  const amountThenDaily = text.match(new RegExp(`(${SPOKEN_NUMBER})\\s*(?:${CURRENCY})?\\s*(?:${DAILY})`, 'iu'));
  if (amountThenDaily?.[1]) {
    const value = lastNumber(amountThenDaily[1]);
    if (value !== null) return { source: amountThenDaily[0], value };
  }
  const dailyThenAmount = text.match(new RegExp(`(?:${DAILY}|daily rate|mazdoori|majduri|मजदूरी|दिहाड़ी|মজুরি|কুলি|కూలి)(?:\\s*(?:is|hai|है|:))?\\s*(${SPOKEN_NUMBER})`, 'iu'));
  if (dailyThenAmount?.[1]) {
    const value = parseIndianNumber(dailyThenAmount[1]);
    if (value !== null) return { source: dailyThenAmount[0], value };
  }
  return null;
}

export function parseAgreement(transcript: string): Agreement {
  const text = transcript.normalize('NFKC').replace(/\s+/g, ' ').trim();
  const agreement: MutableAgreement = { ...EMPTY_AGREEMENT, evidence: {}, rawTranscript: text };

  const worker = matchValue(text, [
    /(?:mera naam|मेरा नाम|हमार नाम|हमार नाव|my name is|আমার নাম|నా పేరు)\s+([\p{L}\p{M} ]{2,40}?)(?=\s+(?:hai|है|ba|बा|is|kal|aaj|tomorrow|today|आज|कल|আগামীকাল|আজ|రేపు|ఈరోజు|\d{1,2}\s*(?:se|से|থেকে|నుంచి)|site|साइट|जगह|জায়গা|সাইট|సైట్)|[,.;।]|$)/iu,
    /(?:worker|मजदूर|শ্রমিক|కార్మికుడు)(?:\s+(?:name|का नाम|নাম|పేరు))?\s*[:=-]?\s*([\p{L}\p{M} ]{2,30}?)(?=[,.;।]|$)/iu,
  ]);
  if (worker) put(agreement, 'workerName', titleCase(worker.value), worker.whole, 0.93);

  const contractor = matchValue(text, [
    /(?:contractor|thekedar|ठेकेदार|ঠিকাদার|కాంట్రాక్టర్)(?:\s+(?:ka naam|name is|का नाम|নাম|పేరు))?\s*[:=-]?\s*([\p{L}\p{M} ]{2,35}?)(?=\s+(?:hai|है|is|site|साइट|সাইট|సైట్)|[,.;।]|$)/iu,
  ]);
  if (contractor) put(agreement, 'contractorName', titleCase(contractor.value), contractor.whole, 0.88);

  const site = matchValue(text, [
    /(?:site|jagah|location|साइट|जगह|काम की जगह|সাইট|কাজের জায়গা|জায়গা|సైట్|పని స్థలం)(?:\s*(?:is|hai|है|बा|:))?\s+(.+?)(?=\s+(?:kaam|काम|work|কাজ|పని)\s*[:=-]?|[,.;।]|$)/iu,
    /(?:kal|aaj|tomorrow|today|कल|आज|আগামীকাল|আজ|రేపు|ఈరోజు|\d{1,2}(?:\s*(?:tarikh|तारीख))?)\s*(?:se|से|থেকে|నుంచి|nundi|నుండి)\s+(.+?)\s+(?:mein|me|par|में|पर|এ|তে|లో|వద్ద)\s+/iu,
  ]);
  if (site) put(agreement, 'site', titleCase(site.value), site.whole, 0.88);

  const work = matchValue(text, [
    /(?:mein|me|par|में|पर|এ|তে|లో|వద్ద)\s+(.+?)\s+(?:ka kaam|का काम|work|কাজ|పని)/iu,
    /(?:kaam|काम|work|কাজ|పని)(?:\s*(?:is|hai|है|:))?\s+(.+?)(?=\s+(?:mazdoori|majduri|मजदूरी|daily|rate|মজুরি|প্রতিদিন|కూలి|రోజుకు)|[,.;।]|$)/iu,
    /([\u0980-\u09ff ]{2,35}?)(?:ের|র)?\s+কাজ(?=[,.;।]|$)/u,
    /([\u0c00-\u0c7f ]{2,35}?)\s+పని(?=[,.;।]|$)/u,
  ]);
  if (work) put(agreement, 'workType', titleCase(work.value), work.whole, 0.88);

  const tomorrowTerms = ['kal se', 'tomorrow', 'कल से', 'আগামীকাল', 'రేపు'];
  const todayTerms = ['aaj se', 'today', 'आज से', 'আজ', 'ఈరోజు'];
  if (tomorrowTerms.some((term) => text.includes(term.normalize('NFKC'))) || /(?:kal se|tomorrow|कल से|আগামীকাল|రేపు)/iu.test(text)) {
    put(agreement, 'startDate', 'Tomorrow', 'spoken tomorrow', 0.94);
  } else if (todayTerms.some((term) => text.includes(term.normalize('NFKC')))) {
    put(agreement, 'startDate', 'Today', 'spoken today', 0.94);
  } else {
    const date = text.match(/(?:^|\s)(\d{1,2})\s*(?:tarikh|तारीख)?\s*(?:se|से|থেকে|నుంచి|nundi|నుండి)/iu);
    const day = date?.[1] ? Number(date[1]) : 0;
    if (day >= 1 && day <= 31) put(agreement, 'startDate', String(day), date?.[0] ?? date![1], 0.9);
  }

  const duration = numberBeforeUnit(text, 'din|days?|दिन|দিন|రోజులు|రోజు');
  if (duration) put(agreement, 'durationDays', duration.value, duration.source, 0.9);

  const hours = numberBeforeUnit(text, 'ghante?|hours?|घंटे?|ঘণ্টা|ঘন্টা|గంటలు|గంట');
  if (hours && hours.value <= 24) put(agreement, 'workingHours', hours.value, hours.source, 0.94);

  const overtime = numberNearKeyword(text, 'overtime|over time|ओवरटाइम|ओवर टाइम|ওভারটাইম|ఓవర్ ?టైం');
  if (overtime) put(agreement, 'overtimeRate', overtime.value, overtime.source, 0.91);

  const advance = numberNearKeyword(text, 'advance|peshgi|अडवांस|एडवांस|पेशगी|অগ্রিম|অ্যাডভান্স|అడ్వాన్స్');
  if (advance) put(agreement, 'advance', advance.value, advance.source, 0.91);

  const rate = dailyRateFrom(text);
  if (rate) put(agreement, 'dailyRate', rate.value, rate.source, 0.94);

  const paymentKeyword = 'payment|paisa|bhugtan|पेमेंट|भुगतान|पैसा|পেমেন্ট|পরিশোধ|টাকা দেব|పేమెంట్|చెల్లింపు';
  const paymentDay = text.match(new RegExp(`(?:${paymentKeyword})(?:\\s*(?:on|ko|के दिन|:|হবে|రోజు))?\\s*(${WEEKDAYS}|today|tomorrow|aaj|kal|आज|कल|আজ|আগামীকাল|ఈరోజు|రేపు)`, 'iu'));
  if (paymentDay?.[1]) {
    put(agreement, 'paymentDate', titleCase(paymentDay[1]), paymentDay[0], 0.92);
  } else {
    const paymentDate = text.match(new RegExp(`(?:${paymentKeyword})(?:\\s*(?:on|ko|:|তারিখ|తేదీ))?\\s*(\\d{1,2})(?:\\s*(?:ko|তারিখ|తేదీ))?`, 'iu'));
    const day = paymentDate?.[1] ? Number(paymentDate[1]) : 0;
    if (day >= 1 && day <= 31) put(agreement, 'paymentDate', String(day), paymentDate?.[0] ?? paymentDate![1], 0.9);
  }

  return agreement;
}

export function parseFieldValue(field: AgreementFieldKey, transcript: string): string | number | null {
  const contextual = parseAgreement(transcript)[field];
  if (contextual !== '' && contextual !== null && contextual !== undefined) return contextual;

  const numericFields: AgreementFieldKey[] = ['durationDays', 'workingHours', 'dailyRate', 'overtimeRate', 'advance'];
  if (numericFields.includes(field)) return lastNumber(transcript);

  const prefixes: Partial<Record<AgreementFieldKey, RegExp>> = {
    workerName: /^(?:mera naam|मेरा नाम|हमार नाम|my name is|আমার নাম|నా పేరు)\s+/iu,
    contractorName: /^(?:contractor|thekedar|ठेकेदार|ঠিকাদার|కాంట్రాక్టర్)(?:\s+(?:name|का नाम|নাম|పేరు))?\s*/iu,
    site: /^(?:site|jagah|location|साइट|जगह|সাইট|জায়গা|సైట్|పని స్థలం)\s*[:=-]?\s*/iu,
    workType: /^(?:kaam|work|काम|কাজ|పని)\s*[:=-]?\s*/iu,
    startDate: /^(?:start|starts|शुरू|শুরু|ప్రారంభం)\s*[:=-]?\s*/iu,
    paymentDate: /^(?:payment|पेमेंट|भुगतान|পেমেন্ট|পরিশোধ|పేమెంట్|చెల్లింపు)\s*[:=-]?\s*/iu,
  };
  return titleCase(clean(transcript.replace(prefixes[field] ?? /^$/, '')));
}

export const REQUIRED_FIELDS: AgreementFieldKey[] = [
  'workerName', 'site', 'workType', 'startDate', 'workingHours', 'dailyRate', 'paymentDate',
];

export function missingRequiredFields(agreement: Agreement): AgreementFieldKey[] {
  return REQUIRED_FIELDS.filter((key) => {
    const value = agreement[key];
    return value === null || value === '' || value === undefined;
  });
}

export function agreementSummary(agreement: Agreement, language: LanguageCode): string {
  const name = agreement.workerName || 'the worker';
  const site = agreement.site || 'the agreed site';
  const work = agreement.workType || 'the agreed work';
  const start = agreement.startDate || 'the agreed date';
  const rate = agreement.dailyRate === null ? 'not agreed' : `₹${agreement.dailyRate}`;
  const hours = agreement.workingHours ?? 'not agreed';
  const overtime = agreement.overtimeRate === null ? 'not agreed' : `₹${agreement.overtimeRate}`;
  const advance = agreement.advance === null ? 'not recorded' : `₹${agreement.advance}`;
  const payment = agreement.paymentDate || 'not agreed';

  switch (language) {
    case 'hi-IN':
      return `${name}, ${start} से ${site} पर ${work} करेगा। रोज की मजदूरी ${rate}, रोज ${hours} घंटे, ओवरटाइम ${overtime} प्रति घंटा, एडवांस ${advance}। भुगतान ${payment} को होगा।`;
    case 'bho-IN':
      return `${name}, ${start} से ${site} पर ${work} करी। रोज के मजूरी ${rate}, रोज ${hours} घंटा, ओवरटाइम ${overtime} प्रति घंटा, एडवांस ${advance}। पइसा ${payment} के मिली।`;
    case 'bn-IN':
      return `${name}, ${start} থেকে ${site}-এ ${work} করবেন। দৈনিক মজুরি ${rate}, প্রতিদিন ${hours} ঘণ্টা, ওভারটাইম প্রতি ঘণ্টা ${overtime}, অগ্রিম ${advance}। পেমেন্ট ${payment}।`;
    case 'te-IN':
      return `${name}, ${start} నుండి ${site} వద్ద ${work} చేస్తారు. రోజువారీ కూలి ${rate}, రోజుకు ${hours} గంటలు, ఓవర్ టైం గంటకు ${overtime}, అడ్వాన్స్ ${advance}. చెల్లింపు ${payment}.`;
    case 'en-IN':
      return `${name} will do ${work} at ${site} from ${start}. The daily rate is ${rate}, ${hours} hours each day, overtime ${overtime} per hour, advance ${advance}. Payment is on ${payment}.`;
  }
}
