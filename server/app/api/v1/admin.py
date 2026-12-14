from datetime import datetime, time, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.biodata import invalidate_public_discovery_cache
from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_admin_user
from app.models.admin_models import (
    AdminAuditLog,
    AdminReportDecision,
    AdminSetting,
    AdminUserControl,
    BiodataReview,
    new_uuid,
)
from app.models.models import (
    BiodataProfile,
    Conversation,
    Interest,
    Message,
    ProfileReport,
    User,
)

router = APIRouter(prefix="/admin", tags=["Administration"])


class UserStatusPatch(BaseModel):
    suspended: bool


class ReviewPatch(BaseModel):
    status: Literal["approved", "rejected"]
    note: str | None = Field(default=None, max_length=500)


class ReportDecisionPatch(BaseModel):
    status: Literal["resolved", "dismissed"]
    note: str | None = Field(default=None, max_length=500)


class SettingsPatch(BaseModel):
    discoveryEnabled: bool | None = None
    requireBiodataReview: bool | None = None


def _bilingual(value: object) -> str:
    if isinstance(value, dict):
        return str(value.get("en") or value.get("bn") or "")
    return str(value or "")


def _iso(value: datetime | None) -> str | None:
    return value.isoformat() if value else None


async def _count(db: AsyncSession, model: type) -> int:
    return int(await db.scalar(select(func.count()).select_from(model)) or 0)


def _audit(
    db: AsyncSession,
    admin: User,
    action: str,
    entity_type: str,
    entity_id: str,
    details: dict | None = None,
) -> None:
    db.add(
        AdminAuditLog(
            id=new_uuid(),
            admin_user_id=admin.id,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            details=details or {},
        )
    )


@router.get("/me")
async def admin_identity(admin: User = Depends(get_admin_user)):
    return {"id": admin.id, "phone": admin.phone}


@router.get("/analytics")
async def analytics(
    days: int = Query(default=30, ge=7, le=90),
    _: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=days - 1)
    start_at = datetime.combine(start_date, time.min, tzinfo=timezone.utc)

    users_daily = await db.execute(
        select(func.date(User.created_at), func.count(User.id))
        .where(User.created_at >= start_at)
        .group_by(func.date(User.created_at))
    )
    profiles_daily = await db.execute(
        select(func.date(BiodataProfile.created_at), func.count(BiodataProfile.id))
        .where(BiodataProfile.created_at >= start_at)
        .group_by(func.date(BiodataProfile.created_at))
    )
    interests_daily = await db.execute(
        select(func.date(Interest.created_at), func.count(Interest.id))
        .where(Interest.created_at >= start_at)
        .group_by(func.date(Interest.created_at))
    )
    by_gender = await db.execute(
        select(BiodataProfile.gender, func.count(BiodataProfile.id))
        .group_by(BiodataProfile.gender)
        .order_by(func.count(BiodataProfile.id).desc())
    )
    by_division = await db.execute(
        select(BiodataProfile.division, func.count(BiodataProfile.id))
        .group_by(BiodataProfile.division)
        .order_by(func.count(BiodataProfile.id).desc())
        .limit(6)
    )

    user_points = {day: count for day, count in users_daily.all()}
    profile_points = {day: count for day, count in profiles_daily.all()}
    interest_points = {day: count for day, count in interests_daily.all()}
    activity = [
        {
            "date": (start_date + timedelta(days=offset)).isoformat(),
            "users": int(user_points.get(start_date + timedelta(days=offset), 0)),
            "profiles": int(profile_points.get(start_date + timedelta(days=offset), 0)),
            "interests": int(interest_points.get(start_date + timedelta(days=offset), 0)),
        }
        for offset in range(days)
    ]

    suspension_count = await db.scalar(
        select(func.count(AdminUserControl.user_id)).where(AdminUserControl.is_suspended.is_(True))
    )
    open_report_count = await db.scalar(
        select(func.count(ProfileReport.id))
        .outerjoin(AdminReportDecision, AdminReportDecision.report_id == ProfileReport.id)
        .where(or_(AdminReportDecision.status.is_(None), AdminReportDecision.status == "open"))
    )
    pending_review_count = await db.scalar(
        select(func.count(BiodataReview.profile_id)).where(BiodataReview.status == "pending")
    )

    return {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "periodDays": days,
        "metrics": {
            "totalUsers": await _count(db, User),
            "totalProfiles": await _count(db, BiodataProfile),
            "suspendedUsers": int(suspension_count or 0),
            "pendingReviews": int(pending_review_count or 0),
            "openReports": int(open_report_count or 0),
            "interests": await _count(db, Interest),
            "conversations": await _count(db, Conversation),
            "messages": await _count(db, Message),
            "newUsers": sum(point["users"] for point in activity),
            "newProfiles": sum(point["profiles"] for point in activity),
        },
        "activity": activity,
        "byGender": [{"label": label, "count": int(count)} for label, count in by_gender.all()],
        "byDivision": [{"label": label, "count": int(count)} for label, count in by_division.all()],
    }


@router.get("/users")
async def list_users(
    q: str = Query(default="", max_length=120),
    account_status: Literal["all", "active", "suspended"] = Query(default="all", alias="status"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(User, BiodataProfile, AdminUserControl)
        .outerjoin(BiodataProfile, BiodataProfile.user_id == User.id)
        .outerjoin(AdminUserControl, AdminUserControl.user_id == User.id)
    )
    count_query = (
        select(func.count(User.id))
        .outerjoin(BiodataProfile, BiodataProfile.user_id == User.id)
        .outerjoin(AdminUserControl, AdminUserControl.user_id == User.id)
    )
    conditions = []
    if q.strip():
        term = f"%{q.strip()}%"
        conditions.append(
            or_(
                User.phone.ilike(term),
                User.id.ilike(term),
                BiodataProfile.code.ilike(term),
                BiodataProfile.name["en"].astext.ilike(term),
            )
        )
    if account_status == "suspended":
        conditions.append(AdminUserControl.is_suspended.is_(True))
    elif account_status == "active":
        conditions.append(
            or_(AdminUserControl.user_id.is_(None), AdminUserControl.is_suspended.is_(False))
        )
    if conditions:
        query = query.where(*conditions)
        count_query = count_query.where(*conditions)

    result = await db.execute(
        query.order_by(User.created_at.desc()).offset(offset).limit(limit)
    )
    rows = result.all()
    total = int(await db.scalar(count_query) or 0)
    return {
        "total": total,
        "items": [
            {
                "id": user.id,
                "phone": user.phone,
                "name": _bilingual(profile.name) if profile else "",
                "profileCode": profile.code if profile else None,
                "joinedAt": user.created_at.isoformat(),
                "onboardingCompleted": user.onboarding_completed,
                "visibility": user.profile_visibility,
                "suspended": bool(control and control.is_suspended),
            }
            for user, profile, control in rows
        ],
    }


@router.patch("/users/{user_id}/suspension")
async def update_user_suspension(
    user_id: str,
    payload: UserStatusPatch,
    admin: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    target = await db.get(User, user_id)
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if user_id in settings.admin_user_ids:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Administrator accounts cannot be suspended here.")

    control = await db.get(AdminUserControl, user_id)
    if not control:
        control = AdminUserControl(user_id=user_id, updated_by=admin.id)
        db.add(control)

    if payload.suspended and not control.is_suspended:
        control.previous_visibility = target.profile_visibility
        target.profile_visibility = "paused"
        control.is_suspended = True
    elif not payload.suspended and control.is_suspended:
        control.is_suspended = False
        if target.profile_visibility == "paused":
            target.profile_visibility = control.previous_visibility or "visible"
        control.previous_visibility = None
    control.updated_by = admin.id
    control.updated_at = datetime.now(timezone.utc)
    _audit(db, admin, "user_suspended" if payload.suspended else "user_reactivated", "user", user_id)
    await db.commit()
    invalidate_public_discovery_cache()
    return {"userId": user_id, "suspended": control.is_suspended}


@router.get("/reviews")
async def list_reviews(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(BiodataReview, BiodataProfile, User)
        .join(BiodataProfile, BiodataProfile.id == BiodataReview.profile_id)
        .join(User, User.id == BiodataProfile.user_id)
        .where(BiodataReview.status == "pending")
    )
    total = int(
        await db.scalar(
            select(func.count(BiodataReview.profile_id)).where(BiodataReview.status == "pending")
        )
        or 0
    )
    result = await db.execute(
        query.order_by(BiodataReview.created_at.asc()).offset(offset).limit(limit)
    )
    return {
        "total": total,
        "items": [
            {
                "profileId": profile.id,
                "code": profile.code,
                "name": _bilingual(profile.name),
                "phone": user.phone,
                "gender": profile.gender,
                "age": profile.age,
                "division": profile.division,
                "district": profile.district,
                "submittedAt": review.created_at.isoformat(),
                "note": review.note,
            }
            for review, profile, user in result.all()
        ],
    }


@router.patch("/reviews/{profile_id}")
async def decide_review(
    profile_id: str,
    payload: ReviewPatch,
    admin: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    review = await db.get(BiodataReview, profile_id)
    profile = await db.get(BiodataProfile, profile_id)
    if not review or not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review not found.")
    if review.status != "pending":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This review has already been decided.")

    owner = await db.get(User, profile.user_id)
    review.status = payload.status
    review.note = payload.note
    review.reviewed_by = admin.id
    review.updated_at = datetime.now(timezone.utc)
    if owner:
        if payload.status == "approved":
            owner.biodata_reviewed_at = datetime.now(timezone.utc)
            control = await db.get(AdminUserControl, owner.id)
            if not control or not control.is_suspended:
                owner.profile_visibility = review.previous_visibility or "visible"
        else:
            owner.profile_visibility = "paused"

    _audit(db, admin, f"biodata_{payload.status}", "biodata", profile_id, {"note": payload.note})
    await db.commit()
    invalidate_public_discovery_cache()
    return {"profileId": profile_id, "status": review.status}


@router.get("/reports")
async def list_reports(
    report_status: Literal["all", "open", "resolved", "dismissed"] = Query(
        default="open", alias="status"
    ),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(ProfileReport, BiodataProfile, AdminReportDecision)
        .join(BiodataProfile, BiodataProfile.id == ProfileReport.reported_biodata_id)
        .outerjoin(AdminReportDecision, AdminReportDecision.report_id == ProfileReport.id)
    )
    count_query = (
        select(func.count(ProfileReport.id))
        .outerjoin(AdminReportDecision, AdminReportDecision.report_id == ProfileReport.id)
    )
    if report_status == "open":
        filter_clause = or_(AdminReportDecision.status.is_(None), AdminReportDecision.status == "open")
    elif report_status != "all":
        filter_clause = AdminReportDecision.status == report_status
    else:
        filter_clause = None
    if filter_clause is not None:
        query = query.where(filter_clause)
        count_query = count_query.where(filter_clause)
    total = int(await db.scalar(count_query) or 0)
    result = await db.execute(
        query.order_by(ProfileReport.created_at.desc()).offset(offset).limit(limit)
    )
    return {
        "total": total,
        "items": [
            {
                "id": report.id,
                "profileId": profile.id,
                "profileCode": profile.code,
                "profileName": _bilingual(profile.name),
                "reason": report.reason,
                "reporterId": report.reporter_user_id,
                "reportedAt": report.created_at.isoformat(),
                "status": decision.status if decision else "open",
                "note": decision.resolution_note if decision else None,
            }
            for report, profile, decision in result.all()
        ],
    }


@router.patch("/reports/{report_id}")
async def decide_report(
    report_id: str,
    payload: ReportDecisionPatch,
    admin: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    report = await db.get(ProfileReport, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found.")
    decision = await db.get(AdminReportDecision, report_id)
    if decision and decision.status != "open":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This report has already been decided.")
    if not decision:
        decision = AdminReportDecision(report_id=report_id)
        db.add(decision)
    decision.status = payload.status
    decision.resolution_note = payload.note
    decision.resolved_by = admin.id
    decision.updated_at = datetime.now(timezone.utc)
    _audit(db, admin, f"report_{payload.status}", "report", report_id, {"note": payload.note})
    await db.commit()
    return {"reportId": report_id, "status": decision.status}


@router.get("/settings")
async def get_admin_settings(
    _: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AdminSetting).where(
            AdminSetting.key.in_(["discovery_enabled", "require_biodata_review"])
        )
    )
    values = {row.key: row.value for row in result.scalars()}
    return {
        "discoveryEnabled": bool(values.get("discovery_enabled", True)),
        "requireBiodataReview": bool(values.get("require_biodata_review", False)),
    }


@router.patch("/settings")
async def update_admin_settings(
    payload: SettingsPatch,
    admin: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    updates = {
        key: value
        for key, value in {
            "discovery_enabled": payload.discoveryEnabled,
            "require_biodata_review": payload.requireBiodataReview,
        }.items()
        if value is not None
    }
    for key, value in updates.items():
        setting = await db.get(AdminSetting, key)
        if not setting:
            setting = AdminSetting(key=key, value=value, updated_by=admin.id)
            db.add(setting)
        else:
            setting.value = value
            setting.updated_by = admin.id
            setting.updated_at = datetime.now(timezone.utc)
        _audit(db, admin, "setting_updated", "setting", key, {"value": value})
    await db.commit()
    if "discovery_enabled" in updates:
        invalidate_public_discovery_cache()
    return await get_admin_settings(db=db, _=admin)


@router.get("/audit")
async def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    _: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db),
):
    total = await _count(db, AdminAuditLog)
    result = await db.execute(
        select(AdminAuditLog, User.phone)
        .join(User, User.id == AdminAuditLog.admin_user_id)
        .order_by(AdminAuditLog.created_at.desc())
        .offset(offset)
        .limit(limit)
    )
    return {
        "total": total,
        "items": [
            {
                "id": log.id,
                "adminPhone": phone,
                "action": log.action,
                "entityType": log.entity_type,
                "entityId": log.entity_id,
                "details": log.details,
                "createdAt": log.created_at.isoformat(),
            }
            for log, phone in result.all()
        ],
    }
