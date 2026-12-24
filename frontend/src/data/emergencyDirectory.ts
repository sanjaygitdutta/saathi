export interface HelplineItem {
  number: string;
  label: string;
  sub: string;
  accent: string;
}

export interface CountryEmergencyProfile {
  countryCode: string;
  countryName: string;
  flag: string;
  primaryNumber: string;
  dialPrefix: string;
  phonePlaceholder: string;
  helplines: HelplineItem[];
}

export const COUNTRY_EMERGENCY_DIRECTORY: Record<string, CountryEmergencyProfile> = {
  US: {
    countryCode: 'US',
    countryName: 'United States',
    flag: '🇺🇸',
    primaryNumber: '911',
    dialPrefix: '1',
    phonePlaceholder: '+1 (555) 234-5678',
    helplines: [
      { number: '911', label: 'Emergency 911', sub: 'Police · Fire · Ambulance (All US)', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '18007997233', label: 'Women & DV Hotline', sub: '24×7 National Support (1-800-799-7233)', accent: 'bg-pink-600 hover:bg-pink-500' },
      { number: '18006564673', label: 'RAINN Safety Line', sub: '24×7 Confidential Support (1-800-656-4673)', accent: 'bg-purple-600 hover:bg-purple-500' },
      { number: '988', label: 'Crisis Lifeline', sub: '24×7 Immediate Support', accent: 'bg-blue-600 hover:bg-blue-500' },
    ],
  },
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    flag: '🇬🇧',
    primaryNumber: '999',
    dialPrefix: '44',
    phonePlaceholder: '+44 7700 900077',
    helplines: [
      { number: '999', label: 'UK Emergency 999', sub: 'Police · Ambulance · Fire (24×7)', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '112', label: 'GSM Emergency 112', sub: 'Works Across UK & Europe', accent: 'bg-pink-600 hover:bg-pink-500' },
      { number: '08082000247', label: "Women's Aid Helpline", sub: '24×7 Freephone Refuge Line', accent: 'bg-purple-600 hover:bg-purple-500' },
      { number: '101', label: 'Police Non-Emergency', sub: 'Local UK Police Assistance', accent: 'bg-blue-600 hover:bg-blue-500' },
    ],
  },
  CA: {
    countryCode: 'CA',
    countryName: 'Canada',
    flag: '🇨🇦',
    primaryNumber: '911',
    dialPrefix: '1',
    phonePlaceholder: '+1 (416) 555-0199',
    helplines: [
      { number: '911', label: 'Emergency 911', sub: 'Police · Fire · Ambulance (All Canada)', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '18668630511', label: 'Assaulted Women Line', sub: '24×7 Crisis & Safety Support', accent: 'bg-pink-600 hover:bg-pink-500' },
      { number: '988', label: 'Crisis Helpline', sub: '24×7 Toll-Free Support', accent: 'bg-purple-600 hover:bg-purple-500' },
      { number: '211', label: 'Community Support', sub: 'Local Safe Shelters & Services', accent: 'bg-blue-600 hover:bg-blue-500' },
    ],
  },
  AU: {
    countryCode: 'AU',
    countryName: 'Australia',
    flag: '🇦🇺',
    primaryNumber: '000',
    dialPrefix: '61',
    phonePlaceholder: '+61 412 345 678',
    helplines: [
      { number: '000', label: 'Triple Zero 000', sub: 'Police · Fire · Ambulance', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '112', label: 'Mobile Emergency 112', sub: 'Works on Any Mobile Network', accent: 'bg-pink-600 hover:bg-pink-500' },
      { number: '1800737732', label: '1800RESPECT', sub: '24×7 Women Safety & Support', accent: 'bg-purple-600 hover:bg-purple-500' },
      { number: '131444', label: 'Police Assistance', sub: 'Non-Urgent Local Police', accent: 'bg-blue-600 hover:bg-blue-500' },
    ],
  },
  DE: {
    countryCode: 'DE',
    countryName: 'Germany / EU',
    flag: '🇩🇪',
    primaryNumber: '112',
    dialPrefix: '49',
    phonePlaceholder: '+49 151 23456789',
    helplines: [
      { number: '112', label: 'EU Emergency 112', sub: 'Fire · Ambulance · Pan-European SOS', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '110', label: 'Polizei 110', sub: 'Direct Police Dispatch', accent: 'bg-blue-600 hover:bg-blue-500' },
      { number: '116016', label: 'Hilfetelefon Frauen', sub: '24×7 Multilingual Women Helpline', accent: 'bg-pink-600 hover:bg-pink-500' },
    ],
  },
  AE: {
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    flag: '🇦🇪',
    primaryNumber: '999',
    dialPrefix: '971',
    phonePlaceholder: '+971 50 123 4567',
    helplines: [
      { number: '999', label: 'UAE Police 999', sub: '24×7 Emergency Police Dispatch', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '998', label: 'Ambulance 998', sub: 'Emergency Medical Service', accent: 'bg-emerald-600 hover:bg-emerald-500' },
      { number: '800111', label: 'Women & Child Support', sub: 'Dubai Foundation 24×7 Helpline', accent: 'bg-pink-600 hover:bg-pink-500' },
      { number: '901', label: 'Police Non-Emergency', sub: 'General Safety Assistance', accent: 'bg-blue-600 hover:bg-blue-500' },
    ],
  },
  SG: {
    countryCode: 'SG',
    countryName: 'Singapore',
    flag: '🇸🇬',
    primaryNumber: '999',
    dialPrefix: '65',
    phonePlaceholder: '+65 9123 4567',
    helplines: [
      { number: '999', label: 'Police 999', sub: 'Singapore Police Force Emergency', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '995', label: 'Ambulance & Fire 995', sub: 'SCDF Emergency Medical', accent: 'bg-emerald-600 hover:bg-emerald-500' },
      { number: '18007775555', label: 'AWARE Women Line', sub: "Women's Helpline Support", accent: 'bg-pink-600 hover:bg-pink-500' },
    ],
  },
  JP: {
    countryCode: 'JP',
    countryName: 'Japan',
    flag: '🇯🇵',
    primaryNumber: '110',
    dialPrefix: '81',
    phonePlaceholder: '+81 90-1234-5678',
    helplines: [
      { number: '110', label: 'Police 110 (警察)', sub: 'Tokyo & Nationwide Emergency Police', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '119', label: 'Ambulance / Fire 119', sub: 'Emergency Medical Rescue', accent: 'bg-emerald-600 hover:bg-emerald-500' },
      { number: '#8103', label: 'Police Support #8103', sub: 'Safety & Harassment Consultation', accent: 'bg-pink-600 hover:bg-pink-500' },
    ],
  },
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    flag: '🇮🇳',
    primaryNumber: '112',
    dialPrefix: '91',
    phonePlaceholder: '+91 98XXXXXXXX',
    helplines: [
      { number: '112', label: 'National Emergency', sub: 'Police · Fire · Medical (All India)', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '1091', label: 'Women Helpline', sub: 'Dedicated Women Police PCR', accent: 'bg-pink-600 hover:bg-pink-500' },
      { number: '181', label: 'Women Distress', sub: '24×7 Support & Rescue', accent: 'bg-purple-600 hover:bg-purple-500' },
      { number: '100', label: 'Police Control', sub: 'Direct City Police Room', accent: 'bg-blue-600 hover:bg-blue-500' },
      { number: '108', label: 'Ambulance', sub: 'Emergency Medical Service', accent: 'bg-emerald-600 hover:bg-emerald-500' },
    ],
  },
  GLOBAL: {
    countryCode: 'GLOBAL',
    countryName: 'Global / International',
    flag: '🌍',
    primaryNumber: '112',
    dialPrefix: '',
    phonePlaceholder: '+CountryCode Phone',
    helplines: [
      { number: '112', label: 'Global GSM SOS 112', sub: 'Works on Mobile Networks Worldwide', accent: 'bg-rose-600 hover:bg-rose-500' },
      { number: '911', label: 'Emergency 911', sub: 'North & South America Emergency', accent: 'bg-pink-600 hover:bg-pink-500' },
      { number: '999', label: 'Emergency 999', sub: 'UK, UAE, Singapore & Commonwealth', accent: 'bg-purple-600 hover:bg-purple-500' },
      { number: '000', label: 'Emergency 000', sub: 'Australia Emergency Services', accent: 'bg-blue-600 hover:bg-blue-500' },
    ],
  },
};

export const EMERGENCY_COUNTRY_LIST = [
  COUNTRY_EMERGENCY_DIRECTORY.GLOBAL,
  COUNTRY_EMERGENCY_DIRECTORY.US,
  COUNTRY_EMERGENCY_DIRECTORY.GB,
  COUNTRY_EMERGENCY_DIRECTORY.CA,
  COUNTRY_EMERGENCY_DIRECTORY.AU,
  COUNTRY_EMERGENCY_DIRECTORY.DE,
  COUNTRY_EMERGENCY_DIRECTORY.AE,
  COUNTRY_EMERGENCY_DIRECTORY.SG,
  COUNTRY_EMERGENCY_DIRECTORY.JP,
  COUNTRY_EMERGENCY_DIRECTORY.IN,
];

export function getEmergencyProfile(countryCode?: string | null): CountryEmergencyProfile {
  if (!countryCode) return COUNTRY_EMERGENCY_DIRECTORY.GLOBAL;
  return COUNTRY_EMERGENCY_DIRECTORY[countryCode.toUpperCase()] ?? COUNTRY_EMERGENCY_DIRECTORY.GLOBAL;
}

/** Format a local or international phone number cleanly for WhatsApp wa.me links. */
export function formatWhatsAppNumber(rawPhone?: string | null, countryCode?: string | null): string {
  const trimmed = (rawPhone || '').trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  // If user explicitly entered a '+' country code, keep exact international digits
  if (trimmed.startsWith('+')) return digits;
  const profile = getEmergencyProfile(countryCode);
  if (digits.length === 10 && profile.dialPrefix) {
    return `${profile.dialPrefix}${digits}`;
  }
  return digits;
}
