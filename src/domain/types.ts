export type LanguageCode = 'hi-IN' | 'bho-IN' | 'bn-IN' | 'te-IN' | 'en-IN';

export type AgreementFieldKey =
  | 'workerName'
  | 'contractorName'
  | 'site'
  | 'workType'
  | 'startDate'
  | 'durationDays'
  | 'workingHours'
  | 'dailyRate'
  | 'overtimeRate'
  | 'advance'
  | 'paymentDate';

export type ReceiptStatus =
  | 'draft'
  | 'worker-recorded'
  | 'change-proposed'
  | 'confirmed-by-both';

export interface FieldEvidence {
  confidence: number;
  sourceText: string;
  confirmed: boolean;
}

export interface Agreement {
  workerName: string;
  contractorName: string;
  site: string;
  workType: string;
  startDate: string;
  durationDays: number | null;
  workingHours: number | null;
  dailyRate: number | null;
  overtimeRate: number | null;
  advance: number | null;
  paymentDate: string;
  rawTranscript: string;
  evidence: Partial<Record<AgreementFieldKey, FieldEvidence>>;
}

export interface Correction {
  field: AgreementFieldKey;
  previousValue: string;
  proposedValue: string;
  proposedBy: 'worker' | 'contractor';
  proposedAt: string;
  accepted: boolean | null;
}

export interface WorkReceipt {
  id: string;
  createdAt: string;
  workerConfirmedAt: string | null;
  contractorConfirmedAt: string | null;
  workerLanguage: LanguageCode;
  contractorLanguage: LanguageCode;
  status: ReceiptStatus;
  agreement: Agreement;
  corrections: Correction[];
  workerAudioUrl?: string;
  contractorAudioUrl?: string;
}

export const FIELD_LABELS: Record<AgreementFieldKey, string> = {
  workerName: 'Worker',
  contractorName: 'Contractor',
  site: 'Work site',
  workType: 'Work',
  startDate: 'Starts',
  durationDays: 'Expected days',
  workingHours: 'Daily hours',
  dailyRate: 'Daily rate',
  overtimeRate: 'Overtime',
  advance: 'Advance',
  paymentDate: 'Payment',
};

export const EMPTY_AGREEMENT: Agreement = {
  workerName: '',
  contractorName: '',
  site: '',
  workType: '',
  startDate: '',
  durationDays: null,
  workingHours: null,
  dailyRate: null,
  overtimeRate: null,
  advance: null,
  paymentDate: '',
  rawTranscript: '',
  evidence: {},
};
