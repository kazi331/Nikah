export type Language = 'en' | 'bn';

export interface BilingualText {
  en: string;
  bn: string;
}

export type AccountFor = 'myself' | 'someone_else';

export type GuardianRelation =
  | 'father'
  | 'mother'
  | 'brother'
  | 'sister'
  | 'guardian'
  | 'other';

export type Gender = 'bride' | 'groom';

export type MaritalStatus = 'unmarried' | 'divorced' | 'widowed';

export type Religion = 'islam' | 'hinduism' | 'christianity' | 'buddhism';

export type EducationLevel =
  | 'ssc'
  | 'hsc'
  | 'diploma'
  | 'honours'
  | 'masters'
  | 'mbbs'
  | 'phd'
  | 'kamil'
  | 'other';

export type PhotoPrivacy = 'everyone' | 'verified_only' | 'on_request';
export type PhotoLockReason = 'login_required' | 'verified_only' | 'on_request';
export type ContactPrivacy = 'accepted_only' | 'guardian_only' | 'private';
export type ProfileVisibility = 'visible' | 'paused' | 'matches_only';

export interface VerificationStatus {
  identityVerified: boolean;
  biodataReviewed: boolean;
  phoneVerified: boolean;
}

export interface PrivacySettings {
  profileVisibility: ProfileVisibility;
  photoPrivacy: PhotoPrivacy;
  requireLoginForPhoto: boolean;
  contactPrivacy: ContactPrivacy;
  discoverableInSearch: boolean;
  showGuardianContactFirst: boolean;
}

export interface BiodataReviewStatus {
  status: 'unreviewed' | 'pending' | 'approved' | 'rejected';
  note: string | null;
  updatedAt: string | null;
}

export interface BiodataProfile {
  id: string;
  code: string;
  name: BilingualText;
  privacyDisplayName: BilingualText;
  gender: Gender;
  managedBy: AccountFor;
  guardianRelation?: GuardianRelation;
  dateOfBirth: string;
  age: number;
  heightCm: number;
  heightLabel: string;
  bloodGroup: string;
  maritalStatus: MaritalStatus;
  religion: Religion;
  division: string;
  district: string;
  upazila: string;
  hometown: BilingualText;
  currentLocation: BilingualText;
  photos: string[];
  photoPrivacy: PhotoPrivacy;
  requireLoginForPhoto?: boolean;
  photoBlurred?: boolean;
  photoLockReason?: PhotoLockReason | null;
  contactPrivacy: ContactPrivacy;
  verification: VerificationStatus;
  about: BilingualText;
  educationLevel: EducationLevel;
  educationDegree: BilingualText;
  institution: BilingualText;
  educationDetails: BilingualText;
  professionCategory: string;
  professionTitle: BilingualText;
  organization: BilingualText;
  careerDetails: BilingualText;
  familyType: BilingualText;
  fatherOccupation: BilingualText;
  motherOccupation: BilingualText;
  siblingsSummary: BilingualText;
  familyBackground: BilingualText;
  guardianName: BilingualText;
  guardianPhoneMasked: string;
  religiousPracticeLevel: 'practicing' | 'moderate' | 'traditional';
  prayerHabit: BilingualText;
  religiousPractices: BilingualText;
  lifestyle: BilingualText;
  dietaryPreference: BilingualText;
  smokingHabit: BilingualText;
  partnerAgeRange: string;
  partnerHeightRange: string;
  partnerExpectations: BilingualText;
  joinedDaysAgo: number;
  matchCategory?: 'today' | 'recommended' | 'recent';
}

export interface UserBiodataDraft {
  managedBy: AccountFor;
  guardianRelation?: GuardianRelation;
  gender: Gender;
  fullName: string;
  dateOfBirth: string;
  age: number;
  heightCm: number;
  bloodGroup: string;
  maritalStatus: MaritalStatus;
  religion: Religion;
  division: string;
  district: string;
  upazila: string;
  educationLevel: EducationLevel;
  educationDegree: string;
  institution: string;
  sscYear: string;
  hscYear: string;
  professionCategory: string;
  professionTitle: string;
  organization: string;
  fatherOccupation: string;
  motherOccupation: string;
  siblingsCount: string;
  familyValues: string;
  guardianName: string;
  guardianRelationLabel: string;
  guardianPhone: string;
  religiousPracticeLevel: 'practicing' | 'moderate' | 'traditional';
  prayerHabit: string;
  religiousNotes: string;
  lifestyleNotes: string;
  dietaryPreference: string;
  smokingHabit: string;
  partnerAgeMin: number;
  partnerAgeMax: number;
  partnerLocationPref: string;
  partnerExpectations: string;
  aboutMe: string;
  photoUrl: string;
  photoPrivacy: PhotoPrivacy;
  requireLoginForPhoto: boolean;
  contactPrivacy: ContactPrivacy;
  profileVisibility?: ProfileVisibility;
  discoverableInSearch?: boolean;
  showGuardianContactFirst?: boolean;
}

export type InterestStatus = 'received' | 'sent' | 'accepted' | 'declined';

export interface InterestRecord {
  id: string;
  profileId: string;
  status: InterestStatus;
  note?: BilingualText;
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  timestamp: string;
  read?: boolean;
}

export interface Conversation {
  id: string;
  profileId: string;
  guardianIncluded?: boolean;
  unreadCount: number;
  lastUpdated: string;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  type: 'interest_received' | 'interest_accepted' | 'message' | 'biodata_review';
  title: BilingualText;
  body: BilingualText;
  timestamp: BilingualText;
  read: boolean;
  targetPath: string;
}

export interface DiscoveryFilters {
  query: string;
  division: string;
  district: string;
  ageMin: number;
  ageMax: number;
  heightMinCm: number;
  heightMaxCm: number;
  educationLevel: string;
  professionCategory: string;
  maritalStatus: string;
  religiousPracticeLevel: string;
  verifiedOnly: boolean;
  recentlyJoinedOnly: boolean;
}
