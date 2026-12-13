from datetime import datetime, timezone
from typing import Literal, Optional

from app.models.models import BiodataProfile, User
from app.schemas.schemas import (
    BilingualTextSchema,
    BiodataProfileResponse,
    PrivacySettingsSchema,
    UserBiodataDraftSchema,
    VerificationStatusSchema,
)
from app.services.blurred_assets import blur_photo_for_response


def cm_to_feet_inches(cm: int) -> str:
    total_inches = round(cm / 2.54)
    feet = total_inches // 12
    inches = total_inches % 12
    return f"{feet}' {inches}\""


def mask_phone(phone: str) -> str:
    cleaned = phone.strip()
    if len(cleaned) < 6:
        return "+880 17••-••••••"
    return f"{cleaned[:9]}-••••{cleaned[-2:]}"


def format_relative_time(dt: datetime) -> str:
    now = datetime.now(timezone.utc)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    diff = now - dt
    minutes = int(diff.total_seconds() // 60)
    if minutes < 1:
        return "Just now"
    if minutes < 60:
        return f"{minutes}m ago"
    hours = minutes // 60
    if hours < 24:
        return f"{hours}h ago"
    days = hours // 24
    if days == 1:
        return "Yesterday"
    return f"{days}d ago"


def _resolve_photo_visibility(
    owner: User,
    is_connected: bool,
    viewer: Optional[User],
) -> tuple[bool, Optional[Literal["login_required", "verified_only", "on_request"]]]:
    """Determine whether the profile's photographs must be blurred for the current viewer."""
    if viewer is not None and viewer.id == owner.id:
        return False, None

    if viewer is None:
        if owner.require_login_for_photos or owner.photo_privacy != "everyone":
            return True, "login_required"
        return False, None

    if owner.photo_privacy == "on_request" and not is_connected:
        return True, "on_request"
    if owner.photo_privacy == "verified_only" and viewer.identity_verified_at is None and not is_connected:
        return True, "verified_only"
    return False, None


def serialize_biodata_for_viewer(
    profile: BiodataProfile,
    owner: User,
    is_connected: bool,
    viewer: Optional[User] = None,
) -> BiodataProfileResponse:
    """
    Server-side privacy serializer:
    - Masks guardian phone unless families have mutually accepted an interest
      and the owner's contact privacy is not 'private'.
    - Replaces clear photos with irreversibly blurred thumbnails whenever
      login or verification/connection privacy restricts photo viewing.
    - Independently exposes identityVerified, biodataReviewed, and phoneVerified.
    """
    can_view_contact = viewer is not None and is_connected and owner.contact_privacy != "private"
    guardian_phone_display = (
        profile.guardian_phone
        if can_view_contact and profile.guardian_phone
        else mask_phone(profile.guardian_phone or owner.phone)
    )

    photo_blurred, photo_lock_reason = _resolve_photo_visibility(owner, is_connected, viewer)
    raw_photos = profile.photos or []
    safe_photos = (
        [blur_photo_for_response(p) for p in raw_photos]
        if photo_blurred
        else raw_photos
    )

    now = datetime.now(timezone.utc)
    created = profile.created_at
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    joined_days = max(0, (now - created).days)

    return BiodataProfileResponse(
        id=profile.id,
        code=profile.code,
        name=BilingualTextSchema(**profile.name),
        privacyDisplayName=BilingualTextSchema(**profile.privacy_display_name),
        gender=profile.gender,  # type: ignore[arg-type]
        managedBy=profile.managed_by,  # type: ignore[arg-type]
        guardianRelation=profile.guardian_relation,
        dateOfBirth=profile.date_of_birth,
        age=profile.age,
        heightCm=profile.height_cm,
        heightLabel=cm_to_feet_inches(profile.height_cm),
        bloodGroup=profile.blood_group,
        maritalStatus=profile.marital_status,  # type: ignore[arg-type]
        religion=profile.religion,  # type: ignore[arg-type]
        division=profile.division,
        district=profile.district,
        upazila=profile.upazila,
        hometown=BilingualTextSchema(**profile.hometown),
        currentLocation=BilingualTextSchema(**profile.current_location),
        photos=safe_photos,
        photoPrivacy=owner.photo_privacy,  # type: ignore[arg-type]
        requireLoginForPhoto=owner.require_login_for_photos,
        photoBlurred=photo_blurred,
        photoLockReason=photo_lock_reason,
        contactPrivacy=owner.contact_privacy,  # type: ignore[arg-type]
        verification=VerificationStatusSchema(
            identityVerified=owner.identity_verified_at is not None,
            biodataReviewed=owner.biodata_reviewed_at is not None,
            phoneVerified=owner.phone_verified_at is not None,
        ),
        about=BilingualTextSchema(**profile.about),
        educationLevel=profile.education_level,
        educationDegree=BilingualTextSchema(**profile.education_degree),
        institution=BilingualTextSchema(**profile.institution),
        educationDetails=BilingualTextSchema(**profile.education_details),
        professionCategory=profile.profession_category,
        professionTitle=BilingualTextSchema(**profile.profession_title),
        organization=BilingualTextSchema(**profile.organization),
        careerDetails=BilingualTextSchema(**profile.career_details),
        familyType=BilingualTextSchema(**profile.family_type),
        fatherOccupation=BilingualTextSchema(**profile.father_occupation),
        motherOccupation=BilingualTextSchema(**profile.mother_occupation),
        siblingsSummary=BilingualTextSchema(**profile.siblings_summary),
        familyBackground=BilingualTextSchema(**profile.family_background),
        guardianName=BilingualTextSchema(**profile.guardian_name),
        guardianPhoneMasked=guardian_phone_display,
        religiousPracticeLevel=profile.religious_practice_level,  # type: ignore[arg-type]
        prayerHabit=BilingualTextSchema(**profile.prayer_habit),
        religiousPractices=BilingualTextSchema(**profile.religious_practices),
        lifestyle=BilingualTextSchema(**profile.lifestyle),
        dietaryPreference=BilingualTextSchema(**profile.dietary_preference),
        smokingHabit=BilingualTextSchema(**profile.smoking_habit),
        partnerAgeRange=f"{profile.partner_age_min} – {profile.partner_age_max}",
        partnerHeightRange=profile.partner_height_range,
        partnerExpectations=BilingualTextSchema(**profile.partner_expectations),
        joinedDaysAgo=joined_days,
        matchCategory=profile.match_category,  # type: ignore[arg-type]
    )


def serialize_user_draft(user: User, profile: BiodataProfile | None) -> UserBiodataDraftSchema:
    if not profile:
        return UserBiodataDraftSchema(
            photoPrivacy=user.photo_privacy,  # type: ignore[arg-type]
            requireLoginForPhoto=user.require_login_for_photos,
            contactPrivacy=user.contact_privacy,  # type: ignore[arg-type]
            profileVisibility=user.profile_visibility,  # type: ignore[arg-type]
            discoverableInSearch=user.discoverable_in_search,
            showGuardianContactFirst=user.show_guardian_contact_first,
        )
    return UserBiodataDraftSchema(
        managedBy=profile.managed_by,  # type: ignore[arg-type]
        guardianRelation=profile.guardian_relation,  # type: ignore[arg-type]
        gender=profile.gender,  # type: ignore[arg-type]
        fullName=profile.name.get("en", ""),
        dateOfBirth=profile.date_of_birth,
        age=profile.age,
        heightCm=profile.height_cm,
        bloodGroup=profile.blood_group,
        maritalStatus=profile.marital_status,  # type: ignore[arg-type]
        religion=profile.religion,  # type: ignore[arg-type]
        division=profile.division,
        district=profile.district,
        upazila=profile.upazila,
        educationLevel=profile.education_level,  # type: ignore[arg-type]
        educationDegree=profile.education_degree.get("en", ""),
        institution=profile.institution.get("en", ""),
        sscYear=profile.ssc_year,
        hscYear=profile.hsc_year,
        professionCategory=profile.profession_category,
        professionTitle=profile.profession_title.get("en", ""),
        organization=profile.organization.get("en", ""),
        fatherOccupation=profile.father_occupation.get("en", ""),
        motherOccupation=profile.mother_occupation.get("en", ""),
        siblingsCount=profile.siblings_summary.get("en", ""),
        familyValues=profile.family_background.get("en", ""),
        guardianName=profile.guardian_name.get("en", ""),
        guardianRelationLabel=profile.guardian_relation or "Father",
        guardianPhone=profile.guardian_phone,
        religiousPracticeLevel=profile.religious_practice_level,  # type: ignore[arg-type]
        prayerHabit=profile.prayer_habit.get("en", ""),
        religiousNotes=profile.religious_practices.get("en", ""),
        lifestyleNotes=profile.lifestyle.get("en", ""),
        dietaryPreference=profile.dietary_preference.get("en", ""),
        smokingHabit=profile.smoking_habit.get("en", ""),
        partnerAgeMin=profile.partner_age_min,
        partnerAgeMax=profile.partner_age_max,
        partnerLocationPref=profile.partner_location_pref,
        partnerExpectations=profile.partner_expectations.get("en", ""),
        aboutMe=profile.about.get("en", ""),
        photoUrl=(profile.photos[0] if profile.photos else ""),
        photoPrivacy=user.photo_privacy,  # type: ignore[arg-type]
        requireLoginForPhoto=user.require_login_for_photos,
        contactPrivacy=user.contact_privacy,  # type: ignore[arg-type]
        profileVisibility=user.profile_visibility,  # type: ignore[arg-type]
        discoverableInSearch=user.discoverable_in_search,
        showGuardianContactFirst=user.show_guardian_contact_first,
    )


def serialize_privacy(user: User) -> PrivacySettingsSchema:
    return PrivacySettingsSchema(
        profileVisibility=user.profile_visibility,  # type: ignore[arg-type]
        photoPrivacy=user.photo_privacy,  # type: ignore[arg-type]
        requireLoginForPhoto=user.require_login_for_photos,
        contactPrivacy=user.contact_privacy,  # type: ignore[arg-type]
        discoverableInSearch=user.discoverable_in_search,
        showGuardianContactFirst=user.show_guardian_contact_first,
    )
