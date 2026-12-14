from datetime import datetime, timedelta, timezone
import json
import random
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.admin_models import (
    AdminAuditLog,
    AdminSetting,
    AdminUserControl,
    BiodataReview,
)
from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    generate_otp_code,
    get_current_user_id,
    hash_otp,
    normalize_bd_phone,
)
from app.models.models import (
    BiodataProfile,
    OtpCode,
    User,
)
from app.schemas.schemas import (
    AuthSessionResponse,
    BilingualTextSchema,
    BootstrapResponse,
    ChatMessageResponse,
    ConversationResponse,
    InterestResponse,
    NotificationResponse,
    OtpRequestResponse,
    OtpRequestSchema,
    OtpVerifySchema,
)
from app.services.privacy import (
    format_relative_time,
    serialize_biodata_for_viewer,
    serialize_privacy,
    serialize_user_draft,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _bilingual(text: str) -> dict:
    return {"en": text, "bn": text}


async def _ensure_blank_biodata(db: AsyncSession, user: User) -> BiodataProfile:
    result = await db.execute(select(BiodataProfile).where(BiodataProfile.user_id == user.id))
    existing = result.scalar_one_or_none()
    if existing:
        return existing

    code = f"NKH-{random.randint(2000, 9999)}"
    profile = BiodataProfile(
        user_id=user.id,
        code=code,
        name=_bilingual(""),
        privacy_display_name=_bilingual("Member"),
        hometown=_bilingual("Dhaka"),
        current_location=_bilingual("Dhaka, Bangladesh"),
        photos=[],
        about=_bilingual(""),
        education_degree=_bilingual(""),
        institution=_bilingual(""),
        education_details=_bilingual(""),
        profession_title=_bilingual(""),
        organization=_bilingual(""),
        career_details=_bilingual(""),
        family_type=_bilingual("Close-knit family"),
        father_occupation=_bilingual(""),
        mother_occupation=_bilingual(""),
        siblings_summary=_bilingual(""),
        family_background=_bilingual(""),
        guardian_name=_bilingual(""),
        guardian_phone="",
        prayer_habit=_bilingual(""),
        religious_practices=_bilingual(""),
        lifestyle=_bilingual(""),
        dietary_preference=_bilingual("Halal"),
        smoking_habit=_bilingual("Non-smoker"),
        partner_expectations=_bilingual(""),
    )
    db.add(profile)
    await db.flush()
    return profile


@router.post("/otp/request", response_model=OtpRequestResponse)
async def request_otp(payload: OtpRequestSchema, db: AsyncSession = Depends(get_db)):
    phone = normalize_bd_phone(payload.phone)
    code = generate_otp_code()
    expires = datetime.now(timezone.utc) + timedelta(minutes=5)

    otp = OtpCode(
        phone=phone,
        code_hash=hash_otp(phone, code),
        expires_at=expires,
    )
    db.add(otp)
    await db.commit()

    return OtpRequestResponse(
        phone=phone,
        expiresInSeconds=300,
        demoCode=code if settings.OTP_MODE == "dev" else None,
    )


@router.post("/otp/verify", response_model=AuthSessionResponse)
async def verify_otp(payload: OtpVerifySchema, db: AsyncSession = Depends(get_db)):
    phone = normalize_bd_phone(payload.phone)
    now = datetime.now(timezone.utc)

    result = await db.execute(
        select(OtpCode)
        .where(
            OtpCode.phone == phone,
            OtpCode.consumed.is_(False),
            OtpCode.expires_at >= now,
        )
        .order_by(OtpCode.created_at.desc())
        .limit(1)
    )
    otp_record = result.scalar_one_or_none()

    is_dev_bypass = settings.OTP_MODE == "dev" and payload.code == "123456"
    if not is_dev_bypass:
        if not otp_record or otp_record.code_hash != hash_otp(phone, payload.code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired verification code.",
            )

    if otp_record:
        otp_record.consumed = True

    user_res = await db.execute(select(User).where(User.phone == phone))
    user = user_res.scalar_one_or_none()
    if not user:
        user = User(phone=phone, phone_verified_at=now)
        db.add(user)
        await db.flush()
        await _ensure_blank_biodata(db, user)
    elif not user.phone_verified_at:
        user.phone_verified_at = now

    await db.commit()
    token = create_access_token(user.id, user.phone)

    return AuthSessionResponse(
        accessToken=token,
        userId=user.id,
        phone=user.phone,
        onboardingCompleted=user.onboarding_completed,
        isAdmin=user.phone in settings.admin_phone_list,
    )


@router.post("/demo", response_model=AuthSessionResponse)
async def demo_login(db: AsyncSession = Depends(get_db)):
    """Convenience login as the seeded demo user (Rafiqur Rahman) when OTP_MODE=dev."""
    if settings.OTP_MODE != "dev":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Demo login disabled in production.")

    res = await db.execute(select(User).where(User.phone == "+8801711220489"))
    user = res.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Demo account not seeded yet. Run `python -m app.services.seed`.",
        )

    token = create_access_token(user.id, user.phone)
    return AuthSessionResponse(
        accessToken=token,
        userId=user.id,
        phone=user.phone,
        onboardingCompleted=user.onboarding_completed,
        isAdmin=user.phone in settings.admin_phone_list,
    )


def _parse_json_list(value: Any) -> list[Any]:
    if value is None:
        return []
    if isinstance(value, str):
        return json.loads(value)
    return list(value)


def _parse_dt(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value
    raw = str(value).strip()
    if raw.endswith("Z"):
        raw = raw[:-1] + "+00:00"
    return datetime.fromisoformat(raw)


_BOOTSTRAP_USER_DATA_SQL = text(
    """
    SELECT
        COALESCE((
            SELECT json_agg(b.blocked_biodata_id)
            FROM user_blocks b
            WHERE b.blocker_user_id = :uid
        ), '[]'::json) AS blocked_ids,
        COALESCE((
            SELECT json_agg(s.target_biodata_id)
            FROM shortlists s
            WHERE s.user_id = :uid
        ), '[]'::json) AS shortlisted_ids,
        COALESCE((
            SELECT json_agg(
                json_build_object(
                    'id', i.id,
                    'sender_user_id', i.sender_user_id,
                    'receiver_user_id', i.receiver_user_id,
                    'status', i.status,
                    'note', i.note,
                    'updated_at', i.updated_at
                )
                ORDER BY i.updated_at DESC
            )
            FROM interests i
            WHERE i.sender_user_id = :uid OR i.receiver_user_id = :uid
        ), '[]'::json) AS interests,
        COALESCE((
            SELECT json_agg(
                json_build_object(
                    'id', c.id,
                    'user_a_id', c.user_a_id,
                    'user_b_id', c.user_b_id,
                    'guardian_included', c.guardian_included,
                    'updated_at', c.updated_at,
                    'messages', COALESCE((
                        SELECT json_agg(
                            json_build_object(
                                'id', m.id,
                                'sender_user_id', m.sender_user_id,
                                'body', m.body,
                                'is_read', m.is_read,
                                'created_at', m.created_at
                            )
                            ORDER BY m.created_at ASC
                        )
                        FROM messages m
                        WHERE m.conversation_id = c.id
                    ), '[]'::json)
                )
                ORDER BY c.updated_at DESC
            )
            FROM conversations c
            WHERE c.user_a_id = :uid OR c.user_b_id = :uid
        ), '[]'::json) AS conversations,
        COALESCE((
            SELECT json_agg(n_row)
            FROM (
                SELECT
                    n.id,
                    n.type,
                    n.title,
                    n.body,
                    n.created_at,
                    n.is_read,
                    n.target_path
                FROM notifications n
                WHERE n.user_id = :uid
                ORDER BY n.created_at DESC
                LIMIT 30
            ) n_row
        ), '[]'::json) AS notifications
    """
)


@router.get("/bootstrap", response_model=BootstrapResponse)
async def get_bootstrap(
    current_user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Hydrates authenticated frontend state in two database round-trips."""
    # Round-trip 1: Load current user + own biodata + all other users with biodata
    users_res = await db.execute(
        select(User, BiodataProfile)
        .outerjoin(BiodataProfile, BiodataProfile.user_id == User.id)
        .where(or_(User.id == current_user_id, BiodataProfile.id.is_not(None)))
        .order_by(BiodataProfile.created_at.desc().nullslast())
    )

    current_user: User | None = None
    my_bio: BiodataProfile | None = None
    rows: list[tuple[BiodataProfile, User]] = []
    for u, p in users_res.all():
        if u.id == current_user_id:
            current_user = u
            my_bio = p
        elif p is not None:
            rows.append((p, u))

    if current_user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found.")

    control_result = await db.execute(
        select(AdminUserControl).where(AdminUserControl.user_id == current_user.id)
    )
    user_control = control_result.scalar_one_or_none()
    suspension_note = None
    if user_control and user_control.is_suspended:
        suspension_result = await db.execute(
            select(AdminAuditLog.details)
            .where(
                AdminAuditLog.entity_type == "user",
                AdminAuditLog.entity_id == current_user.id,
                AdminAuditLog.action == "user_suspended",
            )
            .order_by(AdminAuditLog.created_at.desc())
            .limit(1)
        )
        suspension_details = suspension_result.scalar_one_or_none()
        if suspension_details:
            suspension_note = suspension_details.get("note")

    review_setting = await db.execute(
        select(AdminSetting.value).where(AdminSetting.key == "require_biodata_review")
    )
    require_review = review_setting.scalar_one_or_none() is True
    biodata_review = None
    if my_bio is not None:
        review_result = await db.execute(
            select(BiodataReview).where(BiodataReview.profile_id == my_bio.id)
        )
        biodata_review = review_result.scalar_one_or_none()
    review_status_result = await db.execute(
        select(BiodataReview.profile_id, BiodataReview.status)
    )
    review_status_by_profile = dict(review_status_result.all())

    user_id_to_biodata_id = {u.id: p.id for p, u in rows}

    # Round-trip 2: Fetch blocks, shortlists, interests, conversations+messages, and notifications
    agg_res = await db.execute(_BOOTSTRAP_USER_DATA_SQL, {"uid": current_user_id})
    agg = agg_res.mappings().one()

    blocked_ids = [str(x) for x in _parse_json_list(agg["blocked_ids"])]
    shortlisted_ids = [str(x) for x in _parse_json_list(agg["shortlisted_ids"])]
    interest_rows = _parse_json_list(agg["interests"])
    conv_rows = _parse_json_list(agg["conversations"])
    notif_rows = _parse_json_list(agg["notifications"])

    connected_user_ids: set[str] = set()
    serialized_interests: list[InterestResponse] = []
    for rec in interest_rows:
        is_sender = rec["sender_user_id"] == current_user_id
        other_user_id = rec["receiver_user_id"] if is_sender else rec["sender_user_id"]
        other_bio_id = user_id_to_biodata_id.get(other_user_id)
        if not other_bio_id:
            continue
        status_val = rec["status"]
        if status_val == "accepted":
            connected_user_ids.add(other_user_id)
            fe_status = "accepted"
        elif status_val == "declined":
            fe_status = "declined"
        else:
            fe_status = "sent" if is_sender else "received"

        note_val = rec.get("note")
        serialized_interests.append(
            InterestResponse(
                id=rec["id"],
                profileId=other_bio_id,
                status=fe_status,  # type: ignore[arg-type]
                note=BilingualTextSchema(**note_val) if note_val else None,
                timestamp=format_relative_time(_parse_dt(rec["updated_at"])),
            )
        )

    serialized_profiles = [
        serialize_biodata_for_viewer(
            profile=p,
            owner=u,
            is_connected=u.id in connected_user_ids,
            viewer=current_user,
        )
        for p, u in rows
        if u.profile_visibility != "paused"
        and review_status_by_profile.get(p.id) not in {"pending", "rejected"}
        and (not require_review or u.biodata_reviewed_at is not None)
    ]

    serialized_convs: list[ConversationResponse] = []
    for conv in conv_rows:
        other_user_id = conv["user_b_id"] if conv["user_a_id"] == current_user_id else conv["user_a_id"]
        other_bio_id = user_id_to_biodata_id.get(other_user_id)
        if not other_bio_id:
            continue
        raw_msgs = conv.get("messages") or []
        unread = sum(
            1 for m in raw_msgs if m["sender_user_id"] != current_user_id and not m["is_read"]
        )
        msgs = [
            ChatMessageResponse(
                id=m["id"],
                sender="me" if m["sender_user_id"] == current_user_id else "them",
                text=m["body"],
                timestamp=_parse_dt(m["created_at"]).strftime("%I:%M %p").lstrip("0"),
                read=m["is_read"],
            )
            for m in raw_msgs
        ]
        serialized_convs.append(
            ConversationResponse(
                id=conv["id"],
                profileId=other_bio_id,
                guardianIncluded=conv["guardian_included"],
                unreadCount=unread,
                lastUpdated=format_relative_time(_parse_dt(conv["updated_at"])),
                messages=msgs,
            )
        )

    serialized_notifs = [
        NotificationResponse(
            id=n["id"],
            type=n["type"],
            title=BilingualTextSchema(**n["title"]),
            body=BilingualTextSchema(**n["body"]),
            timestamp=BilingualTextSchema(
                en=format_relative_time(_parse_dt(n["created_at"])),
                bn=format_relative_time(_parse_dt(n["created_at"])),
            ),
            read=n["is_read"],
            targetPath=n["target_path"],
        )
        for n in notif_rows
    ]

    return BootstrapResponse(
        userId=current_user.id,
        phone=current_user.phone,
        onboardingCompleted=current_user.onboarding_completed,
        isAdmin=current_user.phone in settings.admin_phone_list,
        accountSuspended=bool(user_control and user_control.is_suspended),
        suspensionNote=suspension_note,
        userBiodata=serialize_user_draft(current_user, my_bio),
        biodataReview={
            "status": biodata_review.status if biodata_review else "unreviewed",
            "note": biodata_review.note if biodata_review else None,
            "updatedAt": (
                biodata_review.updated_at.isoformat()
                if biodata_review
                else None
            ),
        },
        privacy=serialize_privacy(current_user),
        profiles=serialized_profiles,
        shortlistedIds=shortlisted_ids,
        interests=serialized_interests,
        conversations=serialized_convs,
        blockedIds=blocked_ids,
        notifications=serialized_notifs,
    )
