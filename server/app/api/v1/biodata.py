from datetime import datetime, timedelta, timezone
import time
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.admin_models import AdminSetting, AdminUserControl, BiodataReview
from app.core.database import get_db
from app.core.security import get_current_user, get_optional_current_user
from app.models.models import BiodataProfile, Interest, User, UserBlock
from app.schemas.schemas import BiodataProfileResponse, UserBiodataDraftSchema
from app.services.blurred_assets import compress_photo_data_url
from app.services.privacy import serialize_biodata_for_viewer, serialize_user_draft

router = APIRouter(tags=["Biodata & Discovery"])

_PUBLIC_CACHE_TTL_SECONDS = 30.0
_public_discovery_cache: dict[tuple, tuple[float, list[BiodataProfileResponse]]] = {}


def invalidate_public_discovery_cache() -> None:
    _public_discovery_cache.clear()


def _bilingual(text: str) -> dict:
    return {"en": text, "bn": text}


def _privacy_initial_name(full_name: str) -> str:
    parts = full_name.strip().split()
    if len(parts) >= 2:
        return f"{parts[0]} {parts[1][0]}."
    return parts[0] if parts else "Member"


@router.get("/me/biodata", response_model=UserBiodataDraftSchema)
async def get_my_biodata(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(BiodataProfile).where(BiodataProfile.user_id == current_user.id))
    profile = res.scalar_one_or_none()
    return serialize_user_draft(current_user, profile)


@router.patch("/me/biodata", response_model=UserBiodataDraftSchema)
async def update_my_biodata(
    payload: UserBiodataDraftSchema,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(BiodataProfile).where(BiodataProfile.user_id == current_user.id))
    profile = res.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Biodata not initialized.")

    review_setting = await db.execute(
        select(AdminSetting.value).where(AdminSetting.key == "require_biodata_review")
    )
    require_review = review_setting.scalar_one_or_none() is True
    control_result = await db.execute(
        select(AdminUserControl).where(AdminUserControl.user_id == current_user.id)
    )
    user_control = control_result.scalar_one_or_none()
    review_result = await db.execute(
        select(BiodataReview).where(BiodataReview.profile_id == profile.id)
    )
    review = review_result.scalar_one_or_none()

    profile.managed_by = payload.managedBy
    profile.guardian_relation = payload.guardianRelation
    profile.gender = payload.gender
    profile.name = _bilingual(payload.fullName)
    profile.privacy_display_name = _bilingual(_privacy_initial_name(payload.fullName))
    profile.date_of_birth = payload.dateOfBirth
    profile.age = payload.age
    profile.height_cm = payload.heightCm
    profile.blood_group = payload.bloodGroup
    profile.marital_status = payload.maritalStatus
    profile.religion = payload.religion
    profile.division = payload.division
    profile.district = payload.district
    profile.upazila = payload.upazila
    profile.current_location = _bilingual(f"{payload.district.title()}, Bangladesh")
    profile.education_level = payload.educationLevel
    profile.education_degree = _bilingual(payload.educationDegree)
    profile.institution = _bilingual(payload.institution)
    profile.ssc_year = payload.sscYear
    profile.hsc_year = payload.hscYear
    profile.profession_category = payload.professionCategory
    profile.profession_title = _bilingual(payload.professionTitle)
    profile.organization = _bilingual(payload.organization)
    profile.father_occupation = _bilingual(payload.fatherOccupation)
    profile.mother_occupation = _bilingual(payload.motherOccupation)
    profile.siblings_summary = _bilingual(payload.siblingsCount)
    profile.family_background = _bilingual(payload.familyValues)
    profile.guardian_name = _bilingual(payload.guardianName)
    profile.guardian_phone = payload.guardianPhone
    profile.religious_practice_level = payload.religiousPracticeLevel
    profile.prayer_habit = _bilingual(payload.prayerHabit)
    profile.religious_practices = _bilingual(payload.religiousNotes)
    profile.lifestyle = _bilingual(payload.lifestyleNotes)
    profile.dietary_preference = _bilingual(payload.dietaryPreference)
    profile.smoking_habit = _bilingual(payload.smokingHabit)
    profile.partner_age_min = payload.partnerAgeMin
    profile.partner_age_max = payload.partnerAgeMax
    profile.partner_location_pref = payload.partnerLocationPref
    profile.partner_expectations = _bilingual(payload.partnerExpectations)
    profile.about = _bilingual(payload.aboutMe)
    if payload.photoUrl:
        profile.photos = [compress_photo_data_url(payload.photoUrl)]

    current_user.photo_privacy = payload.photoPrivacy
    current_user.require_login_for_photos = payload.requireLoginForPhoto
    current_user.contact_privacy = payload.contactPrivacy
    current_user.profile_visibility = (
        "paused" if user_control and user_control.is_suspended else payload.profileVisibility
    )
    current_user.discoverable_in_search = payload.discoverableInSearch
    current_user.show_guardian_contact_first = payload.showGuardianContactFirst
    if payload.onboardingCompleted is True:
        current_user.onboarding_completed = True

    if require_review or review is not None:
        current_user.biodata_reviewed_at = None
        now = datetime.now(timezone.utc)
        if review is None:
            review = BiodataReview(profile_id=profile.id)
            db.add(review)
        review.status = "pending"
        review.note = None
        review.reviewed_by = None
        review.updated_at = now

    await db.commit()
    await db.refresh(profile)
    invalidate_public_discovery_cache()
    return serialize_user_draft(current_user, profile)


@router.get("/biodata", response_model=list[BiodataProfileResponse])
async def discover_biodata(
    q: Optional[str] = Query(default=None),
    division: Optional[str] = Query(default=None),
    district: Optional[str] = Query(default=None),
    age_min: int = Query(default=18, ge=18, le=75),
    age_max: int = Query(default=60, ge=18, le=75),
    height_min_cm: int = Query(default=140, ge=120, le=220),
    education_level: Optional[str] = Query(default=None),
    profession_category: Optional[str] = Query(default=None),
    marital_status: Optional[str] = Query(default=None),
    religious_practice_level: Optional[str] = Query(default=None),
    verified_only: bool = Query(default=False),
    recently_joined_only: bool = Query(default=False),
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db),
):
    policy_result = await db.execute(
        select(AdminSetting.value).where(AdminSetting.key == "discovery_enabled")
    )
    if policy_result.scalar_one_or_none() is False:
        return []
    review_setting = await db.execute(
        select(AdminSetting.value).where(AdminSetting.key == "require_biodata_review")
    )
    require_review = review_setting.scalar_one_or_none() is True

    cache_key: Optional[tuple] = None
    if current_user is None:
        cache_key = (
            q or "",
            division or "",
            district or "",
            age_min,
            age_max,
            height_min_cm,
            education_level or "",
            profession_category or "",
            marital_status or "",
            religious_practice_level or "",
            verified_only,
            recently_joined_only,
        )
        cached = _public_discovery_cache.get(cache_key)
        if cached is not None:
            expires_at, cached_items = cached
            if time.monotonic() < expires_at:
                return cached_items

    conditions = [
        User.discoverable_in_search.is_(True),
        BiodataProfile.age >= age_min,
        BiodataProfile.age <= age_max,
        BiodataProfile.height_cm >= height_min_cm,
    ]
    if require_review:
        conditions.append(User.biodata_reviewed_at.is_not(None))
    reviewed_out_subquery = select(BiodataReview.profile_id).where(
        BiodataReview.status.in_(["pending", "rejected"])
    )
    conditions.append(BiodataProfile.id.notin_(reviewed_out_subquery))

    if current_user is not None:
        blocked_subquery = select(UserBlock.blocked_biodata_id).where(
            UserBlock.blocker_user_id == current_user.id
        )
        conditions.extend(
            [
                BiodataProfile.user_id != current_user.id,
                BiodataProfile.id.notin_(blocked_subquery),
                User.profile_visibility != "paused",
            ]
        )
    else:
        conditions.append(User.profile_visibility == "visible")

    if division:
        conditions.append(BiodataProfile.division == division)
    if district:
        conditions.append(BiodataProfile.district == district)
    if education_level:
        conditions.append(BiodataProfile.education_level == education_level)
    if profession_category:
        conditions.append(BiodataProfile.profession_category == profession_category)
    if marital_status:
        conditions.append(BiodataProfile.marital_status == marital_status)
    if religious_practice_level:
        conditions.append(BiodataProfile.religious_practice_level == religious_practice_level)
    if verified_only:
        conditions.append(User.identity_verified_at.is_not(None))
    if recently_joined_only:
        cutoff = datetime.now(timezone.utc) - timedelta(days=14)
        conditions.append(BiodataProfile.created_at >= cutoff)

    res = await db.execute(
        select(BiodataProfile, User)
        .join(User, BiodataProfile.user_id == User.id)
        .where(and_(*conditions))
        .order_by(BiodataProfile.created_at.desc())
    )
    rows = res.all()

    connected_user_ids: set[str] = set()
    if current_user is not None:
        # Check mutual accepted connections for privacy serialization
        acc_res = await db.execute(
            select(Interest).where(
                Interest.status == "accepted",
                or_(
                    Interest.sender_user_id == current_user.id,
                    Interest.receiver_user_id == current_user.id,
                ),
            )
        )
        connected_user_ids = {
            (i.receiver_user_id if i.sender_user_id == current_user.id else i.sender_user_id)
            for i in acc_res.scalars().all()
        }

    items = [
        serialize_biodata_for_viewer(p, u, u.id in connected_user_ids, viewer=current_user)
        for p, u in rows
    ]

    if q and q.strip():
        needle = q.strip().lower()
        items = [
            item
            for item in items
            if needle
            in " ".join(
                [
                    item.name.en,
                    item.name.bn,
                    item.currentLocation.en,
                    item.currentLocation.bn,
                    item.educationDegree.en,
                    item.institution.en,
                    item.professionTitle.en,
                    item.code,
                ]
            ).lower()
        ]

    if cache_key is not None:
        _public_discovery_cache[cache_key] = (time.monotonic() + _PUBLIC_CACHE_TTL_SECONDS, items)

    return items


@router.get("/biodata/{profile_id}", response_model=BiodataProfileResponse)
async def get_biodata_detail(
    profile_id: str,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(BiodataProfile, User)
        .join(User, BiodataProfile.user_id == User.id)
        .where(BiodataProfile.id == profile_id)
    )
    row = res.first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Biodata not found.")
    profile, owner = row

    settings_result = await db.execute(
        select(AdminSetting.key, AdminSetting.value).where(
            AdminSetting.key.in_(["discovery_enabled", "require_biodata_review"])
        )
    )
    policies = {key: value for key, value in settings_result.all()}
    is_owner = current_user is not None and current_user.id == owner.id
    if not policies.get("discovery_enabled", True) and not is_owner:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Biodata not found.")
    if (
        policies.get("require_biodata_review", False)
        and owner.biodata_reviewed_at is None
        and not is_owner
    ):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Biodata not found.")
    review_status = await db.scalar(
        select(BiodataReview.status).where(BiodataReview.profile_id == profile_id)
    )
    if review_status in {"pending", "rejected"} and not is_owner:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Biodata not found.")
    if owner.profile_visibility == "paused" and not is_owner:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Biodata not found.")

    is_connected = False
    if current_user is not None:
        # Check whether mutually connected
        acc_res = await db.execute(
            select(Interest).where(
                Interest.status == "accepted",
                or_(
                    and_(
                        Interest.sender_user_id == current_user.id,
                        Interest.receiver_user_id == owner.id,
                    ),
                    and_(
                        Interest.sender_user_id == owner.id,
                        Interest.receiver_user_id == current_user.id,
                    ),
                ),
            )
        )
        is_connected = acc_res.scalar_one_or_none() is not None
    return serialize_biodata_for_viewer(profile, owner, is_connected, viewer=current_user)
