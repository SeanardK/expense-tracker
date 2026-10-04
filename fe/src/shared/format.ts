const group = (digits: string) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function rupiah(amount: string): string {
  const negative = amount.startsWith('-');
  const [whole = '0', cents = '00'] = amount.replace('-', '').split('.');
  const tail = /^0*$/.test(cents) ? '' : `,${cents.padEnd(2, '0')}`;
  return `${negative ? '-' : ''}Rp ${group(whole)}${tail}`;
}

export function typedAmount(text: string): string {
  const [whole = '', ...rest] = text.replace(/[^\d,]/g, '').split(',');
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, 10);
  if (rest.length === 0) return group(digits);
  return `${group(digits || '0')},${rest.join('').slice(0, 2)}`;
}

export const apiAmount = (typed: string) => typed.replaceAll('.', '').replace(',', '.').replace(/\.$/, '');

export function amountToTyped(amount: string): string {
  const [whole = '', cents = '00'] = amount.split('.');
  return typedAmount(/^0*$/.test(cents) ? whole : `${whole},${cents}`);
}

const pad = (value: number) => String(value).padStart(2, '0');

export const toIsoDate = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function fromIsoDate(iso: string): Date {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function longDate(iso: string): string {
  const date = fromIsoDate(iso);
  return `${date.getDate()} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
}

export const toMonth = (date: Date) => toIsoDate(date).slice(0, 7);

export function monthLabel(month: string): string {
  const [year = '', number = '1'] = month.split('-');
  return `${monthNames[Number(number) - 1]} ${year}`;
}

export function addMonths(month: string, delta: number): string {
  const [year = 1970, number = 1] = month.split('-').map(Number);
  return toMonth(new Date(year, number - 1 + delta, 1));
}

export function monthRange(month: string): { startDate: string; endDate: string } {
  const [year = 1970, number = 1] = month.split('-').map(Number);
  return { startDate: `${month}-01`, endDate: toIsoDate(new Date(year, number, 0)) };
}
