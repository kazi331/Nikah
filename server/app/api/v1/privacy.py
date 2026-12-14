from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.admin_models import AdminUserControl
from app.models.models import Notification, ProfileReport, Shortlist, User, UserBlock
from app.schemas.schemas import PrivacySettingsPatch, PrivacySettingsSchema, ReportCreateSchema
from app.services.privacy import serialize_privacy
from app.api.v1.biodata import invalidate_public_discovery_cache

router = APIRouter(tags=["Privacy, Safety & Notifications"])


@router.patch("/me/privacy", response_model=PrivacySettingsSchema)
async def update_privacy_settings(
    payload: PrivacySettingsPatch,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if payload.profileVisibility is not None:
        control_result = await db.execute(
            select(AdminUserControl).where(
                AdminUserControl.user_id == current_user.id,
                AdminUserControl.is_suspended.is_(True),
            )
        )
        if control_result.scalar_one_or_none() and payload.profileVisibility != "paused":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Suspended accounts cannot change profile visibility.",
            )
        current_user.profile_visibility = payload.profileVisibility
    if payload.photoPrivacy is not None:
        current_user.photo_privacy = payload.photoPrivacy
    if payload.requireLoginForPhoto is not None:
        current_user.require_login_for_photos = payload.requireLoginForPhoto
    if payload.contactPrivacy is not None:
        current_user.contact_privacy = payload.contactPrivacy
    if payload.discoverableInSearch is not None:
        current_user.discoverable_in_search = payload.discoverableInSearch
    if payload.showGuardianContactFirst is not None:
        current_user.show_guardian_contact_first = payload.showGuardianContactFirst

    await db.commit()
    await db.refresh(current_user)
    invalidate_public_discovery_cache()
    return serialize_privacy(current_user)


@router.post("/blocks/{profile_id}", status_code=status.HTTP_201_CREATED)
async def block_profile(
    profile_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    exists = await db.execute(
        select(UserBlock).where(
            UserBlock.blocker_user_id == current_user.id,
            UserBlock.blocked_biodata_id == profile_id,
        )
    )
    if not exists.scalar_one_or_none():
        db.add(UserBlock(blocker_user_id=current_user.id, blocked_biodata_id=profile_id))

    await db.execute(
        delete(Shortlist).where(
            Shortlist.user_id == current_user.id,
            Shortlist.target_biodata_id == profile_id,
        )
    )
    await db.commit()
    return {"blocked": True, "profileId": profile_id}


@router.delete("/blocks/{profile_id}")
async def unblock_profile(
    profile_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(
        delete(UserBlock).where(
            UserBlock.blocker_user_id == current_user.id,
            UserBlock.blocked_biodata_id == profile_id,
        )
    )
    await db.commit()
    return {"blocked": False, "profileId": profile_id}


@router.post("/reports", status_code=status.HTTP_201_CREATED)
async def submit_report(
    payload: ReportCreateSchema,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    db.add(
        ProfileReport(
            reporter_user_id=current_user.id,
            reported_biodata_id=payload.profileId,
            reason=payload.reason,
        )
    )
    await db.commit()
    return {"reported": True}


@router.post("/notifications/read-all")
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    await db.commit()
    return {"ok": True}


@router.post("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(
        update(Notification)
        .where(Notification.id == notification_id, Notification.user_id == current_user.id)
        .values(is_read=True)
    )
    await db.commit()
    return {"ok": True}
