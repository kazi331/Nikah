import type { BilingualText } from '../types';

export interface DivisionData {
  id: string;
  name: BilingualText;
  districts: {
    id: string;
    name: BilingualText;
    upazilas: BilingualText[];
  }[];
}

export const BANGLADESH_DIVISIONS: DivisionData[] = [
  {
    id: 'dhaka',
    name: { en: 'Dhaka', bn: 'ঢাকা' },
    districts: [
      {
        id: 'dhaka',
        name: { en: 'Dhaka', bn: 'ঢাকা' },
        upazilas: [
          { en: 'Dhanmondi', bn: 'ধানমন্ডি' },
          { en: 'Uttara', bn: 'উত্তরা' },
          { en: 'Gulshan / Banani', bn: 'গুলশান / বনানী' },
          { en: 'Mirpur', bn: 'মিরপুর' },
          { en: 'Mohammadpur', bn: 'মোহাম্মদপুর' },
          { en: 'Savar', bn: 'সাভার' },
        ],
      },
      {
        id: 'gazipur',
        name: { en: 'Gazipur', bn: 'গাজীপুর' },
        upazilas: [
          { en: 'Gazipur Sadar', bn: 'গাজীপুর সদর' },
          { en: 'Tongi', bn: 'টঙ্গী' },
          { en: 'Sreepur', bn: 'শ্রীপুর' },
        ],
      },
      {
        id: 'narayanganj',
        name: { en: 'Narayanganj', bn: 'নারায়ণগঞ্জ' },
        upazilas: [
          { en: 'Narayanganj Sadar', bn: 'নারায়ণগঞ্জ সদর' },
          { en: 'Sonargaon', bn: 'সোনারগাঁও' },
          { en: 'Rupganj', bn: 'রূপগঞ্জ' },
        ],
      },
      {
        id: 'tangail',
        name: { en: 'Tangail', bn: 'টাঙ্গাইল' },
        upazilas: [
          { en: 'Tangail Sadar', bn: 'টাঙ্গাইল সদর' },
          { en: 'Mirzapur', bn: 'মির্জাপুর' },
        ],
      },
    ],
  },
  {
    id: 'chattogram',
    name: { en: 'Chattogram', bn: 'চট্টগ্রাম' },
    districts: [
      {
        id: 'chattogram',
        name: { en: 'Chattogram', bn: 'চট্টগ্রাম' },
        upazilas: [
          { en: 'Panchlaish', bn: 'পাঁচলাইশ' },
          { en: 'Agrabad / Double Mooring', bn: 'আগ্রাবাদ / ডবলমুরিং' },
          { en: 'Nasirabad', bn: 'নাসিরাবাদ' },
          { en: 'Hathazari', bn: 'হাটহাজারী' },
        ],
      },
      {
        id: 'cumilla',
        name: { en: 'Cumilla', bn: 'কুমিল্লা' },
        upazilas: [
          { en: 'Cumilla Sadar', bn: 'কুমিল্লা সদর' },
          { en: 'Daudkandi', bn: 'দাউদকান্দি' },
          { en: 'Laksam', bn: 'লাকসাম' },
        ],
      },
      {
        id: 'coxsbazar',
        name: { en: "Cox's Bazar", bn: 'কক্সবাজার' },
        upazilas: [
          { en: "Cox's Bazar Sadar", bn: 'কক্সবাজার সদর' },
          { en: 'Chakaria', bn: 'চকরিয়া' },
        ],
      },
    ],
  },
  {
    id: 'sylhet',
    name: { en: 'Sylhet', bn: 'সিলেট' },
    districts: [
      {
        id: 'sylhet',
        name: { en: 'Sylhet', bn: 'সিলেট' },
        upazilas: [
          { en: 'Sylhet Sadar', bn: 'সিলেট সদর' },
          { en: 'Beanibazar', bn: 'বিয়ানীবাজার' },
          { en: 'Golapganj', bn: 'গোলাপগঞ্জ' },
        ],
      },
      {
        id: 'moulvibazar',
        name: { en: 'Moulvibazar', bn: 'মৌলভীবাজার' },
        upazilas: [
          { en: 'Moulvibazar Sadar', bn: 'মৌলভীবাজার সদর' },
          { en: 'Sreemangal', bn: 'শ্রীমঙ্গল' },
        ],
      },
    ],
  },
  {
    id: 'rajshahi',
    name: { en: 'Rajshahi', bn: 'রাজশাহী' },
    districts: [
      {
        id: 'rajshahi',
        name: { en: 'Rajshahi', bn: 'রাজশাহী' },
        upazilas: [
          { en: 'Boalia', bn: 'বোয়ালিয়া' },
          { en: 'Motihar', bn: 'মতিহার' },
          { en: 'Rajpara', bn: 'রাজপাড়া' },
        ],
      },
      {
        id: 'bogura',
        name: { en: 'Bogura', bn: 'বগুড়া' },
        upazilas: [
          { en: 'Bogura Sadar', bn: 'বগুড়া সদর' },
          { en: 'Sherpur', bn: 'শেরপুর' },
        ],
      },
    ],
  },
  {
    id: 'khulna',
    name: { en: 'Khulna', bn: 'খুলনা' },
    districts: [
      {
        id: 'khulna',
        name: { en: 'Khulna', bn: 'খুলনা' },
        upazilas: [
          { en: 'Sonadanga', bn: 'সোনাডাঙ্গা' },
          { en: 'Khalishpur', bn: 'খালিশপুর' },
        ],
      },
      {
        id: 'jashore',
        name: { en: 'Jashore', bn: 'যশোর' },
        upazilas: [
          { en: 'Jashore Sadar', bn: 'যশোর সদর' },
          { en: 'Abhaynagar', bn: 'অভয়নগর' },
        ],
      },
    ],
  },
  {
    id: 'barishal',
    name: { en: 'Barishal', bn: 'বরিশাল' },
    districts: [
      {
        id: 'barishal',
        name: { en: 'Barishal', bn: 'বরিশাল' },
        upazilas: [
          { en: 'Barishal Sadar', bn: 'বরিশাল সদর' },
          { en: 'Bakerganj', bn: 'বাকেরগঞ্জ' },
        ],
      },
    ],
  },
  {
    id: 'rangpur',
    name: { en: 'Rangpur', bn: 'রংপুর' },
    districts: [
      {
        id: 'rangpur',
        name: { en: 'Rangpur', bn: 'রংপুর' },
        upazilas: [
          { en: 'Rangpur Sadar', bn: 'রংপুর সদর' },
          { en: 'Mithapukur', bn: 'মিঠাপুকুর' },
        ],
      },
    ],
  },
  {
    id: 'mymensingh',
    name: { en: 'Mymensingh', bn: 'ময়মনসিংহ' },
    districts: [
      {
        id: 'mymensingh',
        name: { en: 'Mymensingh', bn: 'ময়মনসিংহ' },
        upazilas: [
          { en: 'Mymensingh Sadar', bn: 'ময়মনসিংহ সদর' },
          { en: 'Trishal', bn: 'ত্রিশাল' },
        ],
      },
    ],
  },
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export const HEIGHT_OPTIONS = [
  { cm: 150, label: `4' 11" (150 cm)`, labelBn: `৪' ১১" (১৫০ সেমি)` },
  { cm: 152, label: `5' 0" (152 cm)`, labelBn: `৫' ০" (১৫২ সেমি)` },
  { cm: 155, label: `5' 1" (155 cm)`, labelBn: `৫' ১" (১৫৫ সেমি)` },
  { cm: 157, label: `5' 2" (157 cm)`, labelBn: `৫' ২" (১৫৭ সেমি)` },
  { cm: 160, label: `5' 3" (160 cm)`, labelBn: `৫' ৩" (১৬০ সেমি)` },
  { cm: 163, label: `5' 4" (163 cm)`, labelBn: `৫' ৪" (১৬৩ সেমি)` },
  { cm: 165, label: `5' 5" (165 cm)`, labelBn: `৫' ৫" (১৬৫ সেমি)` },
  { cm: 168, label: `5' 6" (168 cm)`, labelBn: `৫' ৬" (১৬৮ সেমি)` },
  { cm: 170, label: `5' 7" (170 cm)`, labelBn: `৫' ৭" (১৭০ সেমি)` },
  { cm: 173, label: `5' 8" (173 cm)`, labelBn: `৫' ৮" (১৭৩ সেমি)` },
  { cm: 175, label: `5' 9" (175 cm)`, labelBn: `৫' ৯" (১৭৫ সেমি)` },
  { cm: 178, label: `5' 10" (178 cm)`, labelBn: `৫' ১০" (১৭৮ সেমি)` },
  { cm: 180, label: `5' 11" (180 cm)`, labelBn: `৫' ১১" (১৮০ সেমি)` },
  { cm: 183, label: `6' 0" (183 cm)`, labelBn: `৬' ০" (১৮৩ সেমি)` },
  { cm: 185, label: `6' 1" (185 cm)`, labelBn: `৬' ১" (১৮৫ সেমি)` },
];

export const PROFESSION_CATEGORIES: { id: string; label: BilingualText }[] = [
  { id: 'education', label: { en: 'Education & Academia', bn: 'শিক্ষা ও অধ্যাপনা' } },
  { id: 'medical', label: { en: 'Doctor & Healthcare', bn: 'চিকিৎসা ও স্বাস্থ্যসেবা' } },
  { id: 'engineering', label: { en: 'Engineering & Architecture', bn: 'প্রকৌশল ও স্থাপত্য' } },
  { id: 'software', label: { en: 'Software & Technology', bn: 'সফটওয়্যার ও প্রযুক্তি' } },
  { id: 'banking', label: { en: 'Banking & Finance', bn: 'ব্যাংকিং ও অর্থনীতি' } },
  { id: 'civil_service', label: { en: 'BCS / Government Service', bn: 'বিসিএস / সরকারি চাকরি' } },
  { id: 'business', label: { en: 'Business & Entrepreneurship', bn: 'ব্যবসা ও উদ্যোক্তা' } },
  { id: 'homemaker', label: { en: 'Homemaker / Family Focus', bn: 'গৃহিণী / পরিবারকেন্দ্রিক' } },
];
