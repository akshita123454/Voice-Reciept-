import type { Agreement, AgreementFieldKey, Correction, LanguageCode, WorkReceipt } from './types';

function receiptId(date: Date): string {
  const datePart = date.toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `WR-${datePart}-${randomPart}`;
}

export function createReceipt(
  agreement: Agreement,
  workerLanguage: LanguageCode,
  contractorLanguage: LanguageCode,
  workerAudioUrl?: string,
): WorkReceipt {
  const now = new Date();
  return {
    id: receiptId(now),
    createdAt: now.toISOString(),
    workerConfirmedAt: now.toISOString(),
    contractorConfirmedAt: null,
    workerLanguage,
    contractorLanguage,
    status: 'worker-recorded',
    agreement,
    corrections: [],
    workerAudioUrl,
  };
}

export function confirmByContractor(receipt: WorkReceipt, contractorAudioUrl?: string): WorkReceipt {
  return {
    ...receipt,
    contractorConfirmedAt: new Date().toISOString(),
    contractorAudioUrl,
    status: 'confirmed-by-both',
  };
}

export function proposeCorrection(
  receipt: WorkReceipt,
  field: AgreementFieldKey,
  proposedValue: string,
): WorkReceipt {
  const previousValue = String(receipt.agreement[field] ?? 'Not agreed');
  const correction: Correction = {
    field,
    previousValue,
    proposedValue,
    proposedBy: 'contractor',
    proposedAt: new Date().toISOString(),
    accepted: null,
  };
  return { ...receipt, status: 'change-proposed', corrections: [...receipt.corrections, correction] };
}

export function resolveLatestCorrection(receipt: WorkReceipt, accepted: boolean): WorkReceipt {
  if (receipt.corrections.length === 0) return receipt;
  const corrections = [...receipt.corrections];
  const latest = { ...corrections[corrections.length - 1], accepted };
  corrections[corrections.length - 1] = latest;
  const agreement = { ...receipt.agreement };

  if (accepted) {
    const numericFields: AgreementFieldKey[] = ['durationDays', 'workingHours', 'dailyRate', 'overtimeRate', 'advance'];
    const value = numericFields.includes(latest.field) ? Number(latest.proposedValue) : latest.proposedValue;
    (agreement[latest.field] as string | number | null) = value;
  }

  return {
    ...receipt,
    agreement,
    corrections,
    status: accepted ? 'worker-recorded' : 'worker-recorded',
  };
}

export function serializeReceipt(receipt: WorkReceipt): string {
  const { agreement } = receipt;
  return [
    `VOICE WORK RECEIPT ${receipt.id}`,
    `Status: ${receipt.status.replace(/-/g, ' ')}`,
    `Created: ${new Date(receipt.createdAt).toLocaleString('en-IN')}`,
    `Worker: ${agreement.workerName || 'Not captured'}`,
    `Contractor: ${agreement.contractorName || 'Not captured'}`,
    `Work: ${agreement.workType || 'Not captured'}`,
    `Site: ${agreement.site || 'Not captured'}`,
    `Starts: ${agreement.startDate || 'Not captured'}`,
    `Daily rate: ${agreement.dailyRate === null ? 'Not agreed' : `₹${agreement.dailyRate}`}`,
    `Daily hours: ${agreement.workingHours ?? 'Not agreed'}`,
    `Overtime: ${agreement.overtimeRate === null ? 'Not agreed' : `₹${agreement.overtimeRate}/hour`}`,
    `Advance: ${agreement.advance === null ? 'Not recorded' : `₹${agreement.advance}`}`,
    `Payment: ${agreement.paymentDate || 'Not agreed'}`,
    `Worker confirmed: ${receipt.workerConfirmedAt ? new Date(receipt.workerConfirmedAt).toLocaleString('en-IN') : 'No'}`,
    `Contractor confirmed: ${receipt.contractorConfirmedAt ? new Date(receipt.contractorConfirmedAt).toLocaleString('en-IN') : 'No'}`,
    '',
    'This prototype receipt records what each party confirmed. It is not a government contract.',
  ].join('\n');
}

export function saveReceipt(receipt: WorkReceipt): void {
  const safeReceipt = { ...receipt, workerAudioUrl: undefined, contractorAudioUrl: undefined };
  localStorage.setItem(`work-receipt:${receipt.id}`, JSON.stringify(safeReceipt));
  localStorage.setItem('work-receipt:latest', receipt.id);
}
