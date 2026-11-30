import { describe, expect, it } from 'vitest';
import { parseAgreement, missingRequiredFields, parseFieldValue } from '../src/domain/agreementParser';
import { normalizeDigits, parseIndianNumber, speakDigits } from '../src/domain/indianNumberParser';
import { confirmByContractor, createReceipt, proposeCorrection, resolveLatestCorrection } from '../src/domain/receipt';
import { detectVoiceIntent } from '../src/domain/voiceIntent';

const sample = 'Mera naam Raju hai. Kal se Rajendra Nagar mein masonry ka kaam. Saat sau pachaas rupaye roz, 8 ghante, overtime 100 rupaye ghanta, 500 advance, payment Saturday.';

describe('multilingual voice intent', () => {
  it.each([
    ['haan', 'yes'], ['हाँ', 'yes'], ['हां', 'yes'], ['হ্যাঁ', 'yes'], ['అవును', 'yes'],
    ['yes, correct', 'yes'], ['नहीं', 'no'], ['नही', 'no'], ['না', 'no'], ['కాదు', 'no'],
    ['nahi badlo', 'no'], ['maybe', 'unknown'], ['haan nahi', 'unknown'],
  ] as const)('understands %s as %s', (spoken, expected) => {
    expect(detectVoiceIntent(spoken)).toBe(expected);
  });
});

describe('Indian number parser', () => {
  it.each([
    ['saat sau pachaas', 750],
    ['saade saat sau', 750],
    ['paune aath sau', 775],
    ['dedh sau', 150],
    ['ढाई सौ', 250],
    ['₹1,250', 1250],
    ['सात सौ पचास', 750],
    ['সাত শো পঞ্চাশ', 750],
    ['ఏడు వంద యాభై', 750],
    ['₹৭৫০', 750],
    ['₹౭౫౦', 750],
  ])('parses %s as %i', (spoken, expected) => {
    expect(parseIndianNumber(spoken)).toBe(expected);
  });

  it('normalizes Devanagari digits and formats a confirmation', () => {
    expect(normalizeDigits('₹७५०')).toBe('₹750');
    expect(speakDigits(750)).toBe('7-5-0');
  });
});

describe('agreement parser', () => {
  it('extracts the core demo agreement', () => {
    const agreement = parseAgreement(sample);
    expect(agreement.workerName).toBe('Raju');
    expect(agreement.site).toBe('Rajendra Nagar');
    expect(agreement.workType).toBe('Masonry');
    expect(agreement.startDate).toBe('Tomorrow');
    expect(agreement.dailyRate).toBe(750);
    expect(agreement.workingHours).toBe(8);
    expect(agreement.overtimeRate).toBe(100);
    expect(agreement.advance).toBe(500);
    expect(agreement.paymentDate).toBe('Saturday');
    expect(missingRequiredFields(agreement)).toEqual([]);
  });

  it('extracts an unpunctuated Hindi recognition result without swapping fields', () => {
    const spoken = 'मेरा नाम राजेंद्र है 30 से राजेंद्र नगर में मिस्त्री का काम मजदूरी 750 रुपये रोज 8 घंटे ओवरटाइम 100 रुपये घंटा एडवांस 500 रुपये भुगतान शनिवार';
    const agreement = parseAgreement(spoken);
    expect(agreement.workerName).toBe('राजेंद्र');
    expect(agreement.startDate).toBe('30');
    expect(agreement.site).toBe('राजेंद्र नगर');
    expect(agreement.workType).toBe('मिस्त्री');
    expect(agreement.dailyRate).toBe(750);
    expect(agreement.workingHours).toBe(8);
    expect(agreement.overtimeRate).toBe(100);
    expect(agreement.advance).toBe(500);
    expect(agreement.paymentDate).toBe('शनिवार');
  });

  it('extracts Bengali labelled speech', () => {
    const spoken = 'আমার নাম রাজু। আগামীকাল। সাইট রাজেন্দ্র নগর, কাজ রাজমিস্ত্রি, প্রতিদিন 750 টাকা, 8 ঘণ্টা, ওভারটাইম 100 টাকা, অগ্রিম 500 টাকা, পেমেন্ট শনিবার।';
    const agreement = parseAgreement(spoken);
    expect(agreement.workerName).toBe('রাজু');
    expect(agreement.site).toBe('রাজেন্দ্র নগর');
    expect(agreement.workType).toBe('রাজমিস্ত্রি');
    expect(agreement.startDate).toBe('Tomorrow');
    expect(agreement.dailyRate).toBe(750);
    expect(agreement.workingHours).toBe(8);
    expect(agreement.paymentDate).toBe('শনিবার');
  });

  it('extracts Telugu labelled speech', () => {
    const spoken = 'నా పేరు రాజు. రేపు. సైట్ రాజేంద్ర నగర్, పని మేస్త్రీ, రోజుకు 750 రూపాయలు, 8 గంటలు, ఓవర్ టైం 100 రూపాయలు, అడ్వాన్స్ 500, పేమెంట్ శనివారం.';
    const agreement = parseAgreement(spoken);
    expect(agreement.workerName).toBe('రాజు');
    expect(agreement.site).toBe('రాజేంద్ర నగర్');
    expect(agreement.workType).toBe('మేస్త్రీ');
    expect(agreement.startDate).toBe('Tomorrow');
    expect(agreement.dailyRate).toBe(750);
    expect(agreement.workingHours).toBe(8);
    expect(agreement.paymentDate).toBe('శనివారం');
  });

  it('parses one-field voice corrections in different scripts', () => {
    expect(parseFieldValue('dailyRate', 'सात सौ पचास रुपये')).toBe(750);
    expect(parseFieldValue('workingHours', 'আট ঘণ্টা')).toBe(8);
    expect(parseFieldValue('advance', 'అడ్వాన్స్ ఐదు వంద')).toBe(500);
    expect(parseFieldValue('site', 'సైట్ విజయవాడ')).toBe('విజయవాడ');
    expect(parseFieldValue('paymentDate', 'পেমেন্ট শুক্রবার')).toBe('শুক্রবার');
  });

  it('reports missing required terms instead of inventing them', () => {
    const agreement = parseAgreement('Mera naam Raju hai, 700 rupaye roz.');
    expect(agreement.dailyRate).toBe(700);
    expect(missingRequiredFields(agreement)).toContain('site');
    expect(missingRequiredFields(agreement)).toContain('paymentDate');
  });
});

describe('receipt evidence states', () => {
  it('requires matching contractor confirmation', () => {
    const receipt = createReceipt(parseAgreement(sample), 'hi-IN', 'hi-IN');
    expect(receipt.status).toBe('worker-recorded');
    expect(confirmByContractor(receipt).status).toBe('confirmed-by-both');
  });

  it('preserves a contractor proposal until the worker accepts it', () => {
    const receipt = createReceipt(parseAgreement(sample), 'hi-IN', 'hi-IN');
    const proposed = proposeCorrection(receipt, 'dailyRate', '700');
    expect(proposed.status).toBe('change-proposed');
    expect(proposed.agreement.dailyRate).toBe(750);
    const resolved = resolveLatestCorrection(proposed, true);
    expect(resolved.agreement.dailyRate).toBe(700);
    expect(resolved.corrections[0].accepted).toBe(true);
  });
});
