from datetime import datetime, timedelta, timezone
import random

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    generate_otp_code,
    get_current_user,
    hash_otp,
    normalize_bd_phone,
)
from app.models.models import (
    BiodataProfile,
    Conversation,
    Interest,
    Notification,
    OtpCode,
    Shortlist,
    User,
    UserBlock,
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
    )


@router.get("/bootstrap", response_model=BootstrapResponse)
async def get_bootstrap(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Hydrates authenticated frontend state in one round-trip."""
    my_bio_res = await db.execute(
        select(BiodataProfile).where(BiodataProfile.user_id == current_user.id)
    )
    my_bio = my_bio_res.scalar_one_or_none()

    # Load all other discoverable profiles with their owners
    all_profiles_res = await db.execute(
        select(BiodataProfile, User)
        .join(User, BiodataProfile.user_id == User.id)
        .where(BiodataProfile.user_id != current_user.id)
        .order_by(BiodataProfile.created_at.desc())
    )
    rows = all_profiles_res.all()
    user_id_to_biodata_id = {u.id: p.id for p, u in rows}

    # Blocks (current user's blocked biodata IDs)
    blocks_res = await db.execute(
        select(UserBlock.blocked_biodata_id).where(UserBlock.blocker_user_id == current_user.id)
    )
    blocked_ids = list(blocks_res.scalars().all())

    # Shortlists
    shortlist_res = await db.execute(
        select(Shortlist.target_biodata_id).where(Shortlist.user_id == current_user.id)
    )
    shortlisted_ids = list(shortlist_res.scalars().all())

    # Interests
    interests_res = await db.execute(
        select(Interest)
        .where(
            or_(
                Interest.sender_user_id == current_user.id,
                Interest.receiver_user_id == current_user.id,
            )
        )
        .order_by(Interest.updated_at.desc())
    )
    interest_rows = interests_res.scalars().all()

    connected_user_ids: set[str] = set()
    serialized_interests: list[InterestResponse] = []
    for rec in interest_rows:
        is_sender = rec.sender_user_id == current_user.id
        other_user_id = rec.receiver_user_id if is_sender else rec.sender_user_id
        other_bio_id = user_id_to_biodata_id.get(other_user_id)
        if not other_bio_id:
            continue
        if rec.status == "accepted":
            connected_user_ids.add(other_user_id)
            fe_status = "accepted"
        elif rec.status == "declined":
            fe_status = "declined"
        else:
            fe_status = "sent" if is_sender else "received"

        serialized_interests.append(
            InterestResponse(
                id=rec.id,
                profileId=other_bio_id,
                status=fe_status,  # type: ignore[arg-type]
                note=BilingualTextSchema(**rec.note) if rec.note else None,
                timestamp=format_relative_time(rec.updated_at),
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
    ]

    # Conversations
    conv_res = await db.execute(
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(
            or_(
                Conversation.user_a_id == current_user.id,
                Conversation.user_b_id == current_user.id,
            )
        )
        .order_by(Conversation.updated_at.desc())
    )
    conv_rows = conv_res.scalars().all()
    serialized_convs: list[ConversationResponse] = []
    for conv in conv_rows:
        other_user_id = conv.user_b_id if conv.user_a_id == current_user.id else conv.user_a_id
        other_bio_id = user_id_to_biodata_id.get(other_user_id)
        if not other_bio_id:
            continue
        unread = sum(
            1 for m in conv.messages if m.sender_user_id != current_user.id and not m.is_read
        )
        msgs = [
            ChatMessageResponse(
                id=m.id,
                sender="me" if m.sender_user_id == current_user.id else "them",
                text=m.body,
                timestamp=m.created_at.strftime("%I:%M %p").lstrip("0"),
                read=m.is_read,
            )
            for m in conv.messages
        ]
        serialized_convs.append(
            ConversationResponse(
                id=conv.id,
                profileId=other_bio_id,
                guardianIncluded=conv.guardian_included,
                unreadCount=unread,
                lastUpdated=format_relative_time(conv.updated_at),
                messages=msgs,
            )
        )

    # Notifications
    notif_res = await db.execute(
        select(Notification)
        .where(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(30)
    )
    notif_rows = notif_res.scalars().all()
    serialized_notifs = [
        NotificationResponse(
            id=n.id,
            type=n.type,  # type: ignore[arg-type]
            title=BilingualTextSchema(**n.title),
            body=BilingualTextSchema(**n.body),
            timestamp=BilingualTextSchema(
                en=format_relative_time(n.created_at),
                bn=format_relative_time(n.created_at),
            ),
            read=n.is_read,
            targetPath=n.target_path,
        )
        for n in notif_rows
    ]

    return BootstrapResponse(
        userId=current_user.id,
        phone=current_user.phone,
        onboardingCompleted=current_user.onboarding_completed,
        userBiodata=serialize_user_draft(current_user, my_bio),
        privacy=serialize_privacy(current_user),
        profiles=serialized_profiles,
        shortlistedIds=shortlisted_ids,
        interests=serialized_interests,
        conversations=serialized_convs,
        blockedIds=blocked_ids,
        notifications=serialized_notifs,
    )
