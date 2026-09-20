import { MobileCountryCode } from '../services/master-data.service';

export interface CurrencyOption {
  code: string;
  symbol: string;
  label: string;
  countryName?: string;
  flagUrl?: string;
}

const COUNTRY_CURRENCY_MAP: { [key: string]: { code: string; symbol: string; label: string } } = {
  IN: { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  US: { code: 'USD', symbol: '$', label: 'USD ($)' },
  GB: { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  UK: { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  EU: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  DE: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  FR: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  IT: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  ES: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  NL: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  BE: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  AT: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  IE: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  PT: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  FI: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  GR: { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  AE: { code: 'AED', symbol: 'د.إ', label: 'AED (د.إ)' },
  CA: { code: 'CAD', symbol: '$', label: 'CAD ($)' },
  AU: { code: 'AUD', symbol: '$', label: 'AUD ($)' },
  SG: { code: 'SGD', symbol: '$', label: 'SGD ($)' },
  JP: { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
  CN: { code: 'CNY', symbol: '¥', label: 'CNY (¥)' },
  CH: { code: 'CHF', symbol: 'CHF', label: 'CHF (CHF)' },
  NZ: { code: 'NZD', symbol: '$', label: 'NZD ($)' },
  ZA: { code: 'ZAR', symbol: 'R', label: 'ZAR (R)' },
  BR: { code: 'BRL', symbol: 'R$', label: 'BRL (R$)' },
  RU: { code: 'RUB', symbol: '₽', label: 'RUB (₽)' },
  KR: { code: 'KRW', symbol: '₩', label: 'KRW (₩)' },
  MX: { code: 'MXN', symbol: '$', label: 'MXN ($)' },
  MY: { code: 'MYR', symbol: 'RM', label: 'MYR (RM)' },
  TH: { code: 'THB', symbol: '฿', label: 'THB (฿)' },
  ID: { code: 'IDR', symbol: 'Rp', label: 'IDR (Rp)' },
  PH: { code: 'PHP', symbol: '₱', label: 'PHP (₱)' },
  VN: { code: 'VND', symbol: '₫', label: 'VND (₫)' },
  PK: { code: 'PKR', symbol: '₨', label: 'PKR (₨)' },
  BD: { code: 'BDT', symbol: '৳', label: 'BDT (৳)' },
  LK: { code: 'LKR', symbol: 'Rs', label: 'LKR (Rs)' },
  NP: { code: 'NPR', symbol: 'Rs', label: 'NPR (Rs)' },
  SA: { code: 'SAR', symbol: 'ر.س', label: 'SAR (ر.س)' },
  QA: { code: 'QAR', symbol: 'ر.ق', label: 'QAR (ر.ق)' },
  KW: { code: 'KWD', symbol: 'د.ك', label: 'KWD (د.ك)' },
  BH: { code: 'BHD', symbol: 'د.ب', label: 'BHD (د.ب)' },
  OM: { code: 'OMR', symbol: 'ر.ع.', label: 'OMR (ر.ع.)' },
  EG: { code: 'EGP', symbol: 'E£', label: 'EGP (E£)' },
  NG: { code: 'NGN', symbol: '₦', label: 'NGN (₦)' },
  KE: { code: 'KES', symbol: 'KSh', label: 'KES (KSh)' }
};

export const DEFAULT_CURRENCIES: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)', countryName: 'India', flagUrl: 'https://flagcdn.com/w40/in.png' },
  { code: 'USD', symbol: '$', label: 'USD ($)', countryName: 'United States', flagUrl: 'https://flagcdn.com/w40/us.png' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)', countryName: 'United Kingdom', flagUrl: 'https://flagcdn.com/w40/gb.png' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)', countryName: 'European Union', flagUrl: 'https://flagcdn.com/w40/eu.png' },
  { code: 'AED', symbol: 'د.إ', label: 'AED (د.إ)', countryName: 'United Arab Emirates', flagUrl: 'https://flagcdn.com/w40/ae.png' },
  { code: 'CAD', symbol: '$', label: 'CAD ($)', countryName: 'Canada', flagUrl: 'https://flagcdn.com/w40/ca.png' },
  { code: 'AUD', symbol: '$', label: 'AUD ($)', countryName: 'Australia', flagUrl: 'https://flagcdn.com/w40/au.png' },
  { code: 'SGD', symbol: '$', label: 'SGD ($)', countryName: 'Singapore', flagUrl: 'https://flagcdn.com/w40/sg.png' }
];

export function mapMobileCountryCodesToCurrencies(mccs: MobileCountryCode[]): CurrencyOption[] {
  if (!Array.isArray(mccs) || mccs.length === 0) {
    return DEFAULT_CURRENCIES;
  }

  const mapByCode: { [code: string]: CurrencyOption } = {};

  mapByCode['INR'] = { code: 'INR', symbol: '₹', label: 'INR (₹)', countryName: 'India', flagUrl: 'https://flagcdn.com/w40/in.png' };
  mapByCode['USD'] = { code: 'USD', symbol: '$', label: 'USD ($)', countryName: 'United States', flagUrl: 'https://flagcdn.com/w40/us.png' };

  mccs.forEach(mcc => {
    const cName = (mcc.countryName || '').toLowerCase();
    const key = (mcc.countryCode || mcc.isoAlpha2 || mcc.isoAlpha3 || '').toUpperCase();

    const isIndia = key === 'IN' || key === 'IND' || mcc.mobileCode === '+91' || cName.includes('india');
    const isUS = key === 'US' || key === 'USA' || (mcc.mobileCode === '+1' && (cName.includes('united states') || cName.includes('usa')));

    if (isIndia && mcc.flagUrl) {
      mapByCode['INR'].flagUrl = mcc.flagUrl;
      if (mcc.countryName) mapByCode['INR'].countryName = mcc.countryName;
    }
    if (isUS && mcc.flagUrl) {
      mapByCode['USD'].flagUrl = mcc.flagUrl;
      if (mcc.countryName) mapByCode['USD'].countryName = mcc.countryName;
    }

    const mapped = COUNTRY_CURRENCY_MAP[key];

    if (mapped) {
      if (!mapByCode[mapped.code]) {
        mapByCode[mapped.code] = {
          code: mapped.code,
          symbol: mapped.symbol,
          label: mapped.label,
          countryName: mcc.countryName,
          flagUrl: mcc.flagUrl || `https://flagcdn.com/w40/${key.toLowerCase()}.png`
        };
      } else if (mcc.flagUrl && !mapByCode[mapped.code].flagUrl) {
        mapByCode[mapped.code].flagUrl = mcc.flagUrl;
      }
    } else {
      const fallbackCode = mcc.isoAlpha3 || mcc.countryCode || mcc.countryName || 'CUR';
      if (!mapByCode[fallbackCode]) {
        mapByCode[fallbackCode] = {
          code: fallbackCode,
          symbol: '$',
          label: `${fallbackCode} ($)`,
          countryName: mcc.countryName,
          flagUrl: mcc.flagUrl
        };
      }
    }
  });

  const list: CurrencyOption[] = [mapByCode['INR'], mapByCode['USD']];
  Object.keys(mapByCode).forEach(code => {
    if (code !== 'INR' && code !== 'USD') {
      list.push(mapByCode[code]);
    }
  });

  return list;
}

export function mapApiCurrenciesToOptions(items: { currencyCode: string; currencySymbol: string }[]): CurrencyOption[] {
  if (!Array.isArray(items) || items.length === 0) {
    return DEFAULT_CURRENCIES;
  }

  const mapByCode: { [code: string]: CurrencyOption } = {};
  mapByCode['INR'] = DEFAULT_CURRENCIES[0];
  mapByCode['USD'] = DEFAULT_CURRENCIES[1];

  items.forEach(item => {
    const code = (item.currencyCode || '').toUpperCase();
    const symbol = item.currencySymbol || '$';
    if (code) {
      const countryCodeGuess = code.slice(0, 2).toLowerCase();
      mapByCode[code] = {
        code,
        symbol,
        label: `${code} (${symbol})`,
        countryName: code,
        flagUrl: `https://flagcdn.com/w40/${countryCodeGuess}.png`
      };
    }
  });

  const list: CurrencyOption[] = [mapByCode['INR'], mapByCode['USD']];
  Object.keys(mapByCode).forEach(code => {
    if (code !== 'INR' && code !== 'USD') {
      list.push(mapByCode[code]);
    }
  });

  return list;
}
