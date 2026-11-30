import type { AgreementFieldKey, LanguageCode } from '../domain/types';

interface SpokenPromptSet {
  consent: string;
  agreement: string;
  contractorIntro: string;
  confirmed: string;
  yesNoHelp: string;
}

export const PROMPTS: Record<LanguageCode, SpokenPromptSet> = {
  'hi-IN': {
    consent: 'नमस्ते। मैं आपके काम की बात रिकॉर्ड करके रसीद बनाऊँगा। रिकॉर्डिंग की अनुमति के लिए हाँ बोलिए।',
    agreement: 'अब एक साथ बताइए: नाम, जगह, काम, मजदूरी, घंटे, ओवरटाइम, एडवांस और भुगतान का दिन।',
    contractorIntro: 'मजदूर ने काम की शर्तें रिकॉर्ड की हैं। ध्यान से सुनिए। सही हों तो हाँ, बदलना हो तो नहीं बोलिए।',
    confirmed: 'दोनों तरफ से पुष्टि हो गई। आपकी वॉइस वर्क रसीद तैयार है।',
    yesNoHelp: 'सही है तो हाँ बोलिए, बदलना है तो नहीं बोलिए।',
  },
  'bho-IN': {
    consent: 'नमस्कार। हम रउआ के काम के बात रिकॉर्ड करके रसीद बनाइब। रिकॉर्डिंग खातिर हँ कहीं।',
    agreement: 'अब एके साथ बताईं: नाम, जगह, काम, मजूरी, घंटा, ओवरटाइम, एडवांस आ पइसा मिले के दिन।',
    contractorIntro: 'मजदूर काम के शर्त रिकॉर्ड कइले बा। ध्यान से सुनीं। ठीक बा त हँ कहीं, बदले के बा त ना कहीं।',
    confirmed: 'दूनो ओर से बात पक्का हो गइल। वॉइस वर्क रसीद तैयार बा।',
    yesNoHelp: 'ठीक बा त हँ कहीं, बदले के बा त ना कहीं।',
  },
  'bn-IN': {
    consent: 'নমস্কার। কাজের শর্ত লিখিত রসিদে রাখার জন্য আমি আপনার কথা রেকর্ড করব। সম্মতি দিলে হ্যাঁ বলুন।',
    agreement: 'এখন একসঙ্গে বলুন: নাম, কাজের জায়গা, কাজ, দৈনিক মজুরি, ঘণ্টা, ওভারটাইম, অগ্রিম এবং পেমেন্টের দিন।',
    contractorIntro: 'শ্রমিক কাজের শর্ত রেকর্ড করেছেন। মন দিয়ে শুনুন। ঠিক হলে হ্যাঁ, পরিবর্তন করতে হলে না বলুন।',
    confirmed: 'দুই পক্ষ একই শর্ত নিশ্চিত করেছেন। ভয়েস ওয়ার্ক রসিদ তৈরি হয়েছে।',
    yesNoHelp: 'ঠিক হলে হ্যাঁ বলুন, পরিবর্তন করতে হলে না বলুন।',
  },
  'te-IN': {
    consent: 'నమస్కారం. పని వివరాలతో రసీదు తయారు చేయడానికి మీ మాటను రికార్డ్ చేస్తాను. అంగీకరిస్తే అవును అని చెప్పండి.',
    agreement: 'ఇప్పుడు ఒకేసారి చెప్పండి: పేరు, పని స్థలం, పని, రోజువారీ కూలి, గంటలు, ఓవర్ టైం, అడ్వాన్స్ మరియు చెల్లింపు రోజు.',
    contractorIntro: 'కార్మికుడు పని వివరాలను రికార్డ్ చేశారు. జాగ్రత్తగా వినండి. సరైతే అవును, మార్చాలంటే కాదు అని చెప్పండి.',
    confirmed: 'ఇద్దరూ ఒకే వివరాలను నిర్ధారించారు. వాయిస్ వర్క్ రసీదు సిద్ధమైంది.',
    yesNoHelp: 'సరైతే అవును అని, మార్చాలంటే కాదు అని చెప్పండి.',
  },
  'en-IN': {
    consent: 'Hello. I will record the agreed work terms to create a receipt. Say yes to consent.',
    agreement: 'Please say the name, site, work, wage, hours, overtime, advance and payment day in one sentence.',
    contractorIntro: 'The worker recorded these job terms. Listen carefully. Say yes if they are correct, or no to propose a change.',
    confirmed: 'Both sides have confirmed. Your voice work receipt is ready.',
    yesNoHelp: 'Say yes to confirm, or no to propose one change.',
  },
};

export const FIELD_PROMPTS: Record<LanguageCode, Record<AgreementFieldKey, string>> = {
  'hi-IN': {
    workerName: 'अपना नाम बोलिए।', contractorName: 'ठेकेदार का नाम बोलिए।', site: 'काम की जगह बोलिए।', workType: 'काम का प्रकार बोलिए।', startDate: 'काम शुरू होने की तारीख बोलिए।', durationDays: 'काम कितने दिन चलेगा?', workingHours: 'रोज कितने घंटे काम होगा?', dailyRate: 'रोज की मजदूरी कितनी है?', overtimeRate: 'ओवरटाइम का प्रति घंटा रेट बोलिए।', advance: 'एडवांस की रकम बोलिए।', paymentDate: 'भुगतान का दिन बोलिए।',
  },
  'bho-IN': {
    workerName: 'आपन नाम कहीं।', contractorName: 'ठेकेदार के नाम कहीं।', site: 'काम के जगह कहीं।', workType: 'कवन काम बा, कहीं।', startDate: 'काम शुरू होखे के तारीख कहीं।', durationDays: 'काम केतना दिन चली?', workingHours: 'रोज केतना घंटा काम होई?', dailyRate: 'रोज के मजूरी केतना बा?', overtimeRate: 'ओवरटाइम के घंटा के रेट कहीं।', advance: 'एडवांस के रकम कहीं।', paymentDate: 'पइसा मिले के दिन कहीं।',
  },
  'bn-IN': {
    workerName: 'আপনার নাম বলুন।', contractorName: 'ঠিকাদারের নাম বলুন।', site: 'কাজের জায়গা বলুন।', workType: 'কী কাজ করবেন বলুন।', startDate: 'কাজ শুরুর তারিখ বলুন।', durationDays: 'কাজ কত দিন চলবে?', workingHours: 'প্রতিদিন কত ঘণ্টা কাজ?', dailyRate: 'দৈনিক মজুরি কত?', overtimeRate: 'প্রতি ঘণ্টা ওভারটাইম কত?', advance: 'অগ্রিমের পরিমাণ বলুন।', paymentDate: 'পেমেন্টের দিন বলুন।',
  },
  'te-IN': {
    workerName: 'మీ పేరు చెప్పండి.', contractorName: 'కాంట్రాక్టర్ పేరు చెప్పండి.', site: 'పని స్థలం చెప్పండి.', workType: 'ఏ పని చేయాలో చెప్పండి.', startDate: 'పని ప్రారంభ తేదీ చెప్పండి.', durationDays: 'పని ఎన్ని రోజులు?', workingHours: 'రోజుకు ఎన్ని గంటలు?', dailyRate: 'రోజువారీ కూలి ఎంత?', overtimeRate: 'ఓవర్ టైం గంట రేటు చెప్పండి.', advance: 'అడ్వాన్స్ మొత్తం చెప్పండి.', paymentDate: 'చెల్లింపు రోజు చెప్పండి.',
  },
  'en-IN': {
    workerName: 'Say the worker name.', contractorName: 'Say the contractor name.', site: 'Say the work site.', workType: 'Say the type of work.', startDate: 'Say the work start date.', durationDays: 'Say the expected number of days.', workingHours: 'Say the daily working hours.', dailyRate: 'Say the daily wage.', overtimeRate: 'Say the overtime rate per hour.', advance: 'Say the advance amount.', paymentDate: 'Say the payment day.',
  },
};
