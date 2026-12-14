from datetime import datetime, timedelta, timezone
from typing import Literal
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import String, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.admin_models import (
    AdminAuditLog,
    AdminReportDecision,
    AdminSetting,
    AdminUserControl,
    BiodataReview,
)
from app.models.models import BiodataProfile, Notification, ProfileReport, User

router = APIRouter(prefix="/admin", tags=["Administration"])


async def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.phone not in settings.admin_phone_list:
        raise HTTPException(status_code=403, detail="Administrator access required.")
    return user


class SettingPatch(BaseModel):
    value: bool


class ReviewPatch(BaseModel):
    status: Literal["approved", "rejected"]
    note: str | None = Field(default=None, max_length=500)


class ReportDecisionPatch(BaseModel):
    status: Literal["resolved", "dismissed"]
    note: str | None = Field(default=None, max_length=500)


class SuspensionPatch(BaseModel):
    suspended: bool
    note: str | None = Field(default=None, max_length=500)


def _bilingual_name(name: dict | None) -> str:
    return str((name or {}).get("en") or (name or {}).get("bn") or "Unnamed profile")


def _audit(
    db: AsyncSession,
    admin: User,
    action: str,
    entity_type: str,
    entity_id: str,
    details: dict,
) -> None:
    db.add(
        AdminAuditLog(
            id=str(uuid.uuid4()),
            admin_user_id=admin.id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details,
        )
    )


async def _settings(db: AsyncSession) -> dict[str, bool]:
    result = await db.execute(select(AdminSetting))
    values = {row.key: bool(row.value) for row in result.scalars().all()}
    return {
        "discovery_enabled": values.get("discovery_enabled", True),
        "require_biodata_review": values.get("require_biodata_review", False),
    }


async def _require_recent_profile_view(
    db: AsyncSession,
    admin: User,
    profile_id: str,
) -> None:
    cutoff = datetime.now(timezone.utc) - timedelta(minutes=30)
    viewed = await db.scalar(
        select(AdminAuditLog.id)
        .where(
            AdminAuditLog.admin_user_id == admin.id,
            AdminAuditLog.action == "profile_review_viewed",
            AdminAuditLog.entity_type == "profile",
            AdminAuditLog.entity_id == profile_id,
            AdminAuditLog.created_at >= cutoff,
        )
        .limit(1)
    )
    if viewed is None:
        raise HTTPException(
            status_code=409,
            detail="Open and review this member's full biodata before taking action.",
        )


@router.get("/overview")
async def get_overview(
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    del admin
    today = datetime.now(timezone.utc).date()
    fourteen_days_ago = datetime.now(timezone.utc) - timedelta(days=13)

    users_total = await db.scalar(select(func.count(User.id)))
    profiles_total = await db.scalar(select(func.count(BiodataProfile.id)))
    reports_total = await db.scalar(select(func.count(ProfileReport.id)))
    active_users = await db.scalar(
        select(func.count(User.id)).where(User.profile_visibility != "paused")
    )
    suspended_users = await db.scalar(
        select(func.count(AdminUserControl.user_id)).where(
            AdminUserControl.is_suspended.is_(True)
        )
    )
    signup_rows = await db.execute(
        select(func.date(User.created_at), func.count(User.id))
        .where(User.created_at >= fourteen_days_ago)
        .group_by(func.date(User.created_at))
        .order_by(func.date(User.created_at))
    )
    signups_by_day = {row[0]: row[1] for row in signup_rows.all()}
    signup_trend = [
        {
            "date": (today - timedelta(days=offset)).isoformat(),
            "count": signups_by_day.get(today - timedelta(days=offset), 0),
        }
        for offset in range(13, -1, -1)
    ]

    policy = await _settings(db)
    pending_query = (
        select(func.count(BiodataProfile.id))
        .outerjoin(BiodataReview, BiodataReview.profile_id == BiodataProfile.id)
        .where(BiodataReview.status == "pending")
    )
    if policy["require_biodata_review"]:
        pending_query = (
            select(func.count(BiodataProfile.id))
            .outerjoin(BiodataReview, BiodataReview.profile_id == BiodataProfile.id)
            .where(or_(BiodataReview.status == "pending", BiodataReview.status.is_(None)))
        )
    pending_reviews = await db.scalar(pending_query)
    open_reports = await db.scalar(
        select(func.count(ProfileReport.id))
        .outerjoin(
            AdminReportDecision,
            AdminReportDecision.report_id == ProfileReport.id,
        )
        .where(or_(AdminReportDecision.status == "open", AdminReportDecision.status.is_(None)))
    )
    audit_rows = await db.execute(
        select(AdminAuditLog).order_by(AdminAuditLog.created_at.desc()).limit(8)
    )
    recent_activity = [
        {
            "id": item.id,
            "action": item.action,
            "entity_type": item.entity_type,
            "entity_id": item.entity_id,
            "details": item.details,
            "created_at": item.created_at,
        }
        for item in audit_rows.scalars().all()
    ]
    return {
        "metrics": {
            "users_total": users_total or 0,
            "profiles_total": profiles_total or 0,
            "active_users": active_users or 0,
            "suspended_users": suspended_users or 0,
            "reports_total": reports_total or 0,
            "open_reports": open_reports or 0,
            "pending_reviews": pending_reviews or 0,
        },
        "signup_trend": signup_trend,
        "recent_activity": recent_activity,
        "settings": policy,
    }


@router.get("/profiles")
async def list_profiles(
    query: str = Query(default="", max_length=100),
    status: Literal["all", "pending", "approved", "rejected"] = "all",
    limit: int = Query(default=100, ge=1, le=200),
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    statement = (
        select(BiodataProfile, User, BiodataReview, AdminUserControl)
        .join(User, User.id == BiodataProfile.user_id)
        .outerjoin(BiodataReview, BiodataReview.profile_id == BiodataProfile.id)
        .outerjoin(AdminUserControl, AdminUserControl.user_id == User.id)
        .order_by(BiodataProfile.created_at.desc())
        .limit(limit)
    )
    if query:
        search = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                BiodataProfile.code.ilike(search),
                User.phone.ilike(search),
                func.cast(BiodataProfile.name, String).ilike(search),
            )
        )
    if status == "pending":
        policy = await _settings(db)
        pending_filter = BiodataReview.status == "pending"
        if policy["require_biodata_review"]:
            pending_filter = or_(pending_filter, BiodataReview.status.is_(None))
        statement = statement.where(pending_filter)
    elif status in {"approved", "rejected"}:
        statement = statement.where(BiodataReview.status == status)

    result = await db.execute(statement)
    profiles = []
    for profile, user, review, control in result.all():
        profiles.append(
            {
                "id": profile.id,
                "user_id": user.id,
                "code": profile.code,
                "name": _bilingual_name(profile.name),
                "phone": user.phone,
                "gender": profile.gender,
                "division": profile.division,
                "visibility": user.profile_visibility,
                "created_at": profile.created_at,
                "review_status": review.status if review else "unreviewed",
                "review_note": review.note if review else None,
                "suspended": bool(control and control.is_suspended),
            }
        )
    return profiles


@router.get("/profiles/{profile_id}/review-details")
async def get_profile_review_details(
    profile_id: str,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(BiodataProfile, User, BiodataReview, AdminUserControl)
        .join(User, User.id == BiodataProfile.user_id)
        .outerjoin(BiodataReview, BiodataReview.profile_id == BiodataProfile.id)
        .outerjoin(AdminUserControl, AdminUserControl.user_id == User.id)
        .where(BiodataProfile.id == profile_id)
    )
    row = result.one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Profile not found.")

    profile, user, review, control = row
    _audit(
        db,
        admin,
        "profile_review_viewed",
        "profile",
        profile_id,
        {"code": profile.code},
    )
    await db.commit()
    return {
        "id": profile.id,
        "user_id": user.id,
        "code": profile.code,
        "name": profile.name,
        "gender": profile.gender,
        "managed_by": profile.managed_by,
        "guardian_relation": profile.guardian_relation,
        "date_of_birth": profile.date_of_birth,
        "age": profile.age,
        "height_cm": profile.height_cm,
        "blood_group": profile.blood_group,
        "marital_status": profile.marital_status,
        "religion": profile.religion,
        "division": profile.division,
        "district": profile.district,
        "upazila": profile.upazila,
        "hometown": profile.hometown,
        "current_location": profile.current_location,
        "photos": profile.photos,
        "about": profile.about,
        "education_level": profile.education_level,
        "education_degree": profile.education_degree,
        "institution": profile.institution,
        "education_details": profile.education_details,
        "ssc_year": profile.ssc_year,
        "hsc_year": profile.hsc_year,
        "profession_category": profile.profession_category,
        "profession_title": profile.profession_title,
        "organization": profile.organization,
        "career_details": profile.career_details,
        "family_type": profile.family_type,
        "father_occupation": profile.father_occupation,
        "mother_occupation": profile.mother_occupation,
        "siblings_summary": profile.siblings_summary,
        "family_background": profile.family_background,
        "guardian_name": profile.guardian_name,
        "guardian_phone": profile.guardian_phone,
        "religious_practice_level": profile.religious_practice_level,
        "prayer_habit": profile.prayer_habit,
        "religious_practices": profile.religious_practices,
        "lifestyle": profile.lifestyle,
        "dietary_preference": profile.dietary_preference,
        "smoking_habit": profile.smoking_habit,
        "partner_age_min": profile.partner_age_min,
        "partner_age_max": profile.partner_age_max,
        "partner_height_range": profile.partner_height_range,
        "partner_location_pref": profile.partner_location_pref,
        "partner_expectations": profile.partner_expectations,
        "member": {
            "phone": user.phone,
            "onboarding_completed": user.onboarding_completed,
            "profile_visibility": user.profile_visibility,
            "discoverable_in_search": user.discoverable_in_search,
            "photo_privacy": user.photo_privacy,
            "contact_privacy": user.contact_privacy,
            "phone_verified_at": user.phone_verified_at,
            "identity_verified_at": user.identity_verified_at,
            "biodata_reviewed_at": user.biodata_reviewed_at,
            "created_at": user.created_at,
            "updated_at": user.updated_at,
        },
        "review": {
            "status": review.status if review else "unreviewed",
            "note": review.note if review else None,
            "updated_at": review.updated_at if review else None,
        },
        "suspended": bool(control and control.is_suspended),
    }


@router.patch("/profiles/{profile_id}/review")
async def review_profile(
    profile_id: str,
    payload: ReviewPatch,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    if payload.status == "rejected" and not (payload.note and payload.note.strip()):
        raise HTTPException(
            status_code=422,
            detail="An admin note is required when returning biodata.",
        )
    result = await db.execute(
        select(BiodataProfile, User)
        .join(User, User.id == BiodataProfile.user_id)
        .where(BiodataProfile.id == profile_id)
    )
    profile, user = result.one_or_none() or (None, None)
    if profile is None or user is None:
        raise HTTPException(status_code=404, detail="Profile not found.")
    await _require_recent_profile_view(db, admin, profile_id)

    review_result = await db.execute(
        select(BiodataReview).where(BiodataReview.profile_id == profile_id)
    )
    review = review_result.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if review is None:
        review = BiodataReview(profile_id=profile_id)
        db.add(review)
    review.status = payload.status
    review.note = payload.note
    review.reviewed_by = admin.id
    review.updated_at = now
    if payload.status == "approved":
        user.biodata_reviewed_at = now
        title = {"en": "Biodata approved", "bn": "বায়োডাটা অনুমোদিত হয়েছে"}
        message_en = "Your biodata has been reviewed and approved."
        message_bn = "আপনার বায়োডাটা পর্যালোচনা করে অনুমোদন করা হয়েছে।"
    else:
        user.biodata_reviewed_at = None
        title = {"en": "Changes requested on your biodata", "bn": "বায়োডাটায় সংশোধন প্রয়োজন"}
        message_en = "Your biodata was reviewed. Please update it and submit it for review again."
        message_bn = "আপনার বায়োডাটা পর্যালোচনা করা হয়েছে। অনুগ্রহ করে সংশোধন করে আবার পর্যালোচনার জন্য জমা দিন।"
    if payload.note:
        message_en = f"{message_en} Moderator note: {payload.note}"
        message_bn = f"{message_bn} মডারেটরের নোট: {payload.note}"
    db.add(
        Notification(
            user_id=user.id,
            type="biodata_review",
            title=title,
            body={"en": message_en, "bn": message_bn},
            target_path="/profile",
            is_read=False,
        )
    )
    _audit(
        db,
        admin,
        f"profile_{payload.status}",
        "profile",
        profile_id,
        {"code": profile.code, "note": payload.note},
    )
    await db.commit()
    return {"id": profile_id, "status": payload.status, "note": payload.note}


@router.patch("/users/{user_id}/suspension")
async def update_suspension(
    user_id: str,
    payload: SuspensionPatch,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    if payload.suspended and not (payload.note and payload.note.strip()):
        raise HTTPException(
            status_code=422,
            detail="An admin note is required when suspending an account.",
        )
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.phone in settings.admin_phone_list:
        raise HTTPException(status_code=400, detail="Administrator accounts cannot be suspended here.")

    profile_id = await db.scalar(
        select(BiodataProfile.id).where(BiodataProfile.user_id == user_id)
    )
    if profile_id is not None:
        await _require_recent_profile_view(db, admin, profile_id)
        if payload.suspended:
            review_status = await db.scalar(
                select(BiodataReview.status).where(
                    BiodataReview.profile_id == profile_id
                )
            )
            if review_status == "rejected":
                raise HTTPException(
                    status_code=409,
                    detail="A returned biodata profile cannot be suspended.",
                )

    result = await db.execute(
        select(AdminUserControl).where(AdminUserControl.user_id == user_id)
    )
    control = result.scalar_one_or_none()
    if control is None:
        control = AdminUserControl(user_id=user_id, updated_by=admin.id)
        db.add(control)
    if payload.suspended and not control.is_suspended:
        control.previous_visibility = user.profile_visibility
        user.profile_visibility = "paused"
    elif not payload.suspended and control.is_suspended:
        user.profile_visibility = control.previous_visibility or "visible"
        control.previous_visibility = None
    control.is_suspended = payload.suspended
    control.updated_by = admin.id
    control.updated_at = datetime.now(timezone.utc)
    _audit(
        db,
        admin,
        "user_suspended" if payload.suspended else "user_reinstated",
        "user",
        user_id,
        {"phone": user.phone, "note": payload.note},
    )
    await db.commit()
    return {"user_id": user_id, "suspended": control.is_suspended}


@router.get("/reports")
async def list_reports(
    status: Literal["open", "resolved", "dismissed", "all"] = "open",
    limit: int = Query(default=100, ge=1, le=200),
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    statement = (
        select(ProfileReport, BiodataProfile, User, AdminReportDecision)
        .join(BiodataProfile, BiodataProfile.id == ProfileReport.reported_biodata_id)
        .join(User, User.id == BiodataProfile.user_id)
        .outerjoin(
            AdminReportDecision,
            AdminReportDecision.report_id == ProfileReport.id,
        )
        .order_by(ProfileReport.created_at.desc())
        .limit(limit)
    )
    if status != "all":
        statement = statement.where(
            AdminReportDecision.status == status
            if status != "open"
            else or_(AdminReportDecision.status == "open", AdminReportDecision.status.is_(None))
        )
    result = await db.execute(statement)
    return [
        {
            "id": report.id,
            "reason": report.reason,
            "created_at": report.created_at,
            "reporter_user_id": report.reporter_user_id,
            "profile_id": profile.id,
            "profile_code": profile.code,
            "profile_name": _bilingual_name(profile.name),
            "profile_phone": user.phone,
            "status": decision.status if decision else "open",
            "resolution_note": decision.resolution_note if decision else None,
        }
        for report, profile, user, decision in result.all()
    ]


@router.patch("/reports/{report_id}")
async def decide_report(
    report_id: str,
    payload: ReportDecisionPatch,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ProfileReport).where(ProfileReport.id == report_id)
    )
    report = result.scalar_one_or_none()
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")
    result = await db.execute(
        select(AdminReportDecision).where(AdminReportDecision.report_id == report_id)
    )
    decision = result.scalar_one_or_none()
    if decision is None:
        decision = AdminReportDecision(report_id=report_id)
        db.add(decision)
    decision.status = payload.status
    decision.resolution_note = payload.note
    decision.resolved_by = admin.id
    decision.updated_at = datetime.now(timezone.utc)
    _audit(
        db,
        admin,
        f"report_{payload.status}",
        "report",
        report_id,
        {"reason": report.reason, "note": payload.note},
    )
    await db.commit()
    return {"id": report_id, "status": payload.status, "note": payload.note}


@router.get("/settings")
async def get_admin_settings(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await _settings(db)


@router.patch("/settings/{key}")
async def update_admin_setting(
    key: Literal["discovery_enabled", "require_biodata_review"],
    payload: SettingPatch,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(AdminSetting).where(AdminSetting.key == key))
    setting = result.scalar_one_or_none()
    if setting is None:
        setting = AdminSetting(key=key, value=payload.value, updated_by=admin.id)
        db.add(setting)
    else:
        setting.value = payload.value
        setting.updated_by = admin.id
        setting.updated_at = datetime.now(timezone.utc)
    _audit(
        db,
        admin,
        "setting_updated",
        "setting",
        key,
        {"value": payload.value},
    )
    await db.commit()
    if key in {"discovery_enabled", "require_biodata_review"}:
        from app.api.v1.biodata import invalidate_public_discovery_cache

        invalidate_public_discovery_cache()
    return {"key": key, "value": payload.value}


@router.get("/audit")
async def list_audit_logs(
    limit: int = Query(default=100, ge=1, le=300),
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AdminAuditLog, User.phone)
        .join(User, User.id == AdminAuditLog.admin_user_id)
        .order_by(AdminAuditLog.created_at.desc())
        .limit(limit)
    )
    return [
        {
            "id": entry.id,
            "admin_phone": phone,
            "action": entry.action,
            "entity_type": entry.entity_type,
            "entity_id": entry.entity_id,
            "details": entry.details,
            "created_at": entry.created_at,
        }
        for entry, phone in result.all()
    ]
