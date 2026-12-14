from typing import Literal, Optional

from pydantic import BaseModel, Field


class BilingualTextSchema(BaseModel):
    en: str
    bn: str


class VerificationStatusSchema(BaseModel):
    identityVerified: bool
    biodataReviewed: bool
    phoneVerified: bool


class PrivacySettingsSchema(BaseModel):
    profileVisibility: Literal["visible", "paused", "matches_only"] = "visible"
    photoPrivacy: Literal["everyone", "verified_only", "on_request"] = "everyone"
    requireLoginForPhoto: bool = True
    contactPrivacy: Literal["accepted_only", "guardian_only", "private"] = "accepted_only"
    discoverableInSearch: bool = True
    showGuardianContactFirst: bool = True


class PrivacySettingsPatch(BaseModel):
    profileVisibility: Optional[Literal["visible", "paused", "matches_only"]] = None
    photoPrivacy: Optional[Literal["everyone", "verified_only", "on_request"]] = None
    requireLoginForPhoto: Optional[bool] = None
    contactPrivacy: Optional[Literal["accepted_only", "guardian_only", "private"]] = None
    discoverableInSearch: Optional[bool] = None
    showGuardianContactFirst: Optional[bool] = None


class OtpRequestSchema(BaseModel):
    phone: str = Field(..., min_length=10, max_length=20)


class OtpRequestResponse(BaseModel):
    phone: str
    expiresInSeconds: int = 300
    demoCode: Optional[str] = None


class OtpVerifySchema(BaseModel):
    phone: str
    code: str = Field(..., min_length=6, max_length=6)


class AuthSessionResponse(BaseModel):
    accessToken: str
    tokenType: str = "bearer"
    userId: str
    phone: str
    onboardingCompleted: bool
    isAdmin: bool = False


class UserBiodataDraftSchema(BaseModel):
    managedBy: Literal["myself", "someone_else"] = "myself"
    guardianRelation: Optional[Literal["father", "mother", "brother", "sister", "guardian", "other"]] = None
    gender: Literal["bride", "groom"] = "groom"
    fullName: str = ""
    dateOfBirth: str = "1997-04-12"
    age: int = 28
    heightCm: int = 175
    bloodGroup: str = "B+"
    maritalStatus: Literal["unmarried", "divorced", "widowed"] = "unmarried"
    religion: Literal["islam", "hinduism", "christianity", "buddhism"] = "islam"
    division: str = "dhaka"
    district: str = "dhaka"
    upazila: str = "Dhanmondi"
    educationLevel: Literal["ssc", "hsc", "diploma", "honours", "masters", "mbbs", "phd", "kamil", "other"] = "masters"
    educationDegree: str = ""
    institution: str = ""
    sscYear: str = ""
    hscYear: str = ""
    professionCategory: str = "banking"
    professionTitle: str = ""
    organization: str = ""
    fatherOccupation: str = ""
    motherOccupation: str = ""
    siblingsCount: str = ""
    familyValues: str = ""
    guardianName: str = ""
    guardianRelationLabel: str = "Father"
    guardianPhone: str = ""
    religiousPracticeLevel: Literal["practicing", "moderate", "traditional"] = "practicing"
    prayerHabit: str = ""
    religiousNotes: str = ""
    lifestyleNotes: str = ""
    dietaryPreference: str = ""
    smokingHabit: str = "Non-smoker"
    partnerAgeMin: int = 22
    partnerAgeMax: int = 30
    partnerLocationPref: str = "Dhaka or anywhere in Bangladesh"
    partnerExpectations: str = ""
    aboutMe: str = ""
    photoUrl: str = ""
    photoPrivacy: Literal["everyone", "verified_only", "on_request"] = "everyone"
    requireLoginForPhoto: bool = True
    contactPrivacy: Literal["accepted_only", "guardian_only", "private"] = "accepted_only"
    profileVisibility: Literal["visible", "paused", "matches_only"] = "visible"
    discoverableInSearch: bool = True
    showGuardianContactFirst: bool = True
    onboardingCompleted: Optional[bool] = None


class BiodataProfileResponse(BaseModel):
    id: str
    code: str
    name: BilingualTextSchema
    privacyDisplayName: BilingualTextSchema
    gender: Literal["bride", "groom"]
    managedBy: Literal["myself", "someone_else"]
    guardianRelation: Optional[str] = None
    dateOfBirth: str
    age: int
    heightCm: int
    heightLabel: str
    bloodGroup: str
    maritalStatus: Literal["unmarried", "divorced", "widowed"]
    religion: Literal["islam", "hinduism", "christianity", "buddhism"]
    division: str
    district: str
    upazila: str
    hometown: BilingualTextSchema
    currentLocation: BilingualTextSchema
    photos: list[str]
    photoPrivacy: Literal["everyone", "verified_only", "on_request"]
    requireLoginForPhoto: bool = True
    photoBlurred: bool = False
    photoLockReason: Optional[Literal["login_required", "verified_only", "on_request"]] = None
    contactPrivacy: Literal["accepted_only", "guardian_only", "private"]
    verification: VerificationStatusSchema
    about: BilingualTextSchema
    educationLevel: str
    educationDegree: BilingualTextSchema
    institution: BilingualTextSchema
    educationDetails: BilingualTextSchema
    professionCategory: str
    professionTitle: BilingualTextSchema
    organization: BilingualTextSchema
    careerDetails: BilingualTextSchema
    familyType: BilingualTextSchema
    fatherOccupation: BilingualTextSchema
    motherOccupation: BilingualTextSchema
    siblingsSummary: BilingualTextSchema
    familyBackground: BilingualTextSchema
    guardianName: BilingualTextSchema
    guardianPhoneMasked: str
    religiousPracticeLevel: Literal["practicing", "moderate", "traditional"]
    prayerHabit: BilingualTextSchema
    religiousPractices: BilingualTextSchema
    lifestyle: BilingualTextSchema
    dietaryPreference: BilingualTextSchema
    smokingHabit: BilingualTextSchema
    partnerAgeRange: str
    partnerHeightRange: str
    partnerExpectations: BilingualTextSchema
    joinedDaysAgo: int
    matchCategory: Optional[Literal["today", "recommended", "recent"]] = None


class InterestCreateSchema(BaseModel):
    profileId: str
    note: Optional[str] = None


class InterestRespondSchema(BaseModel):
    action: Literal["accepted", "declined"]


class InterestResponse(BaseModel):
    id: str
    profileId: str
    status: Literal["received", "sent", "accepted", "declined"]
    note: Optional[BilingualTextSchema] = None
    timestamp: str


class ChatMessageResponse(BaseModel):
    id: str
    sender: Literal["me", "them"]
    text: str
    timestamp: str
    read: bool = True


class ConversationResponse(BaseModel):
    id: str
    profileId: str
    guardianIncluded: bool = True
    unreadCount: int = 0
    lastUpdated: str
    messages: list[ChatMessageResponse]


class MessageCreateSchema(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)


class ReportCreateSchema(BaseModel):
    profileId: str
    reason: str = Field(..., min_length=2, max_length=64)


class NotificationResponse(BaseModel):
    id: str
    type: Literal["interest_received", "interest_accepted", "message", "biodata_review"]
    title: BilingualTextSchema
    body: BilingualTextSchema
    timestamp: BilingualTextSchema
    read: bool
    targetPath: str


class BiodataReviewStatusSchema(BaseModel):
    status: Literal["unreviewed", "pending", "approved", "rejected"]
    note: Optional[str] = None
    updatedAt: Optional[str] = None


class BootstrapResponse(BaseModel):
    userId: str
    phone: str
    onboardingCompleted: bool
    isAdmin: bool = False
    accountSuspended: bool = False
    suspensionNote: Optional[str] = None
    userBiodata: UserBiodataDraftSchema
    biodataReview: BiodataReviewStatusSchema
    privacy: PrivacySettingsSchema
    profiles: list[BiodataProfileResponse]
    shortlistedIds: list[str]
    interests: list[InterestResponse]
    conversations: list[ConversationResponse]
    blockedIds: list[str]
    notifications: list[NotificationResponse]
