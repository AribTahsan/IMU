import { addDays, format, parseISO } from 'date-fns';
export const DEMO_DATE = '2026-12-05';
export const TIMEZONE = 'Asia/Dhaka';
export type Language = 'en' | 'bn';
export const localeFor = (language: Language) => language === 'bn' ? 'bn-BD' : 'en-BD';
export const number = (value: number, digits = 0, language: Language = 'en') => new Intl.NumberFormat(localeFor(language), { maximumFractionDigits: digits }).format(value);
export const money = (value: number, language: Language = 'en') => `৳${number(value, 0, language)}`;
export const shortMoney = (value: number) => value >= 1000 ? `৳${number(value / 1000, 1)}k` : money(value);
export const day = (offset: number, base = DEMO_DATE) => format(addDays(parseISO(base), offset), 'yyyy-MM-dd');
export const dateLabel = (value: string, language: Language = 'en') => new Intl.DateTimeFormat(localeFor(language), { month: 'short', day: 'numeric', timeZone: TIMEZONE }).format(new Date(value + 'T06:00:00Z'));
export const pct = (value: number, digits = 1) => `${number(value, digits)}%`;
export function downloadCsv(name: string, headers: string[], rows: (string | number)[][]) {
  const escape = (value: string | number) => {
    const cell = typeof value === 'string' && /^[\s]*[=+@-]/.test(value) ? "'" + value : String(value);
    return '"' + cell.replaceAll('"', '""') + '"';
  };
  const url = URL.createObjectURL(new Blob(['\ufeff' + [headers, ...rows].map(row => row.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name + '.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
