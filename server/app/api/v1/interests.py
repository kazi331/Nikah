from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    BiodataProfile,
    Conversation,
    Interest,
    Message,
    Notification,
    Shortlist,
    User,
)
from app.schemas.schemas import (
    BilingualTextSchema,
    InterestCreateSchema,
    InterestRespondSchema,
    InterestResponse,
)
from app.services.privacy import format_relative_time

router = APIRouter(tags=["Shortlist & Interests"])


@router.post("/shortlist/{profile_id}")
async def toggle_shortlist(
    profile_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    existing_res = await db.execute(
        select(Shortlist).where(
            Shortlist.user_id == current_user.id,
            Shortlist.target_biodata_id == profile_id,
        )
    )
    existing = existing_res.scalar_one_or_none()
    if existing:
        await db.delete(existing)
        await db.commit()
        return {"shortlisted": False, "profileId": profile_id}

    db.add(Shortlist(user_id=current_user.id, target_biodata_id=profile_id))
    await db.commit()
    return {"shortlisted": True, "profileId": profile_id}


@router.post("/interests", response_model=InterestResponse, status_code=status.HTTP_201_CREATED)
async def send_interest(
    payload: InterestCreateSchema,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    target_res = await db.execute(
        select(BiodataProfile).where(BiodataProfile.id == payload.profileId)
    )
    target_profile = target_res.scalar_one_or_none()
    if not target_profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target biodata not found.")

    if target_profile.user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot send interest to yourself.")

    dup_res = await db.execute(
        select(Interest).where(
            or_(
                and_(
                    Interest.sender_user_id == current_user.id,
                    Interest.receiver_user_id == target_profile.user_id,
                ),
                and_(
                    Interest.sender_user_id == target_profile.user_id,
                    Interest.receiver_user_id == current_user.id,
                ),
            )
        )
    )
    existing = dup_res.scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An interest already exists.")

    note_obj = (
        {"en": payload.note, "bn": payload.note}
        if payload.note
        else {
            "en": "Assalamu Alaikum. We appreciated your biodata and would be glad to connect respectfully with your family.",
            "bn": "আসসালামু আলাইকুম। আপনার বায়োডাটা দেখে ভালো লেগেছে। আপনার পরিবারের সাথে পরিচিত হতে আগ্রহী।",
        }
    )

    interest = Interest(
        sender_user_id=current_user.id,
        receiver_user_id=target_profile.user_id,
        status="pending",
        note=note_obj,
    )
    db.add(interest)

    db.add(
        Notification(
            user_id=target_profile.user_id,
            type="interest_received",
            title={"en": "New family interest received", "bn": "নতুন পারিবারিক প্রস্তাব এসেছে"},
            body={
                "en": "A member expressed interest in your biodata.",
                "bn": "একজন সদস্য আপনার বায়োডাটায় আগ্রহ প্রকাশ করেছেন।",
            },
            target_path="/interests",
        )
    )

    await db.commit()
    await db.refresh(interest)

    return InterestResponse(
        id=interest.id,
        profileId=payload.profileId,
        status="sent",
        note=BilingualTextSchema(**note_obj),
        timestamp=format_relative_time(interest.created_at),
    )


@router.patch("/interests/{interest_id}", response_model=InterestResponse)
async def respond_to_interest(
    interest_id: str,
    payload: InterestRespondSchema,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(Interest).where(Interest.id == interest_id))
    interest = res.scalar_one_or_none()
    if not interest or interest.receiver_user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Interest not found.")

    interest.status = payload.action

    sender_bio_res = await db.execute(
        select(BiodataProfile).where(BiodataProfile.user_id == interest.sender_user_id)
    )
    sender_bio = sender_bio_res.scalar_one_or_none()

    if payload.action == "accepted":
        user_a, user_b = sorted([current_user.id, interest.sender_user_id])
        conv_res = await db.execute(
            select(Conversation).where(
                Conversation.user_a_id == user_a,
                Conversation.user_b_id == user_b,
            )
        )
        if not conv_res.scalar_one_or_none():
            conv = Conversation(user_a_id=user_a, user_b_id=user_b, guardian_included=True)
            db.add(conv)
            await db.flush()
            db.add(
                Message(
                    conversation_id=conv.id,
                    sender_user_id=current_user.id,
                    body="Assalamu Alaikum. Thank you for connecting with our family on NIKAH.",
                    is_read=False,
                )
            )

        db.add(
            Notification(
                user_id=interest.sender_user_id,
                type="interest_accepted",
                title={"en": "Interest accepted", "bn": "প্রস্তাব গৃহীত হয়েছে"},
                body={
                    "en": "Your family interest was accepted. You may now start a respectful conversation.",
                    "bn": "আপনার পারিবারিক প্রস্তাব গৃহীত হয়েছে। এখন সম্মানজনক কথোপকথন শুরু করতে পারবেন।",
                },
                target_path="/messages",
            )
        )

    await db.commit()
    await db.refresh(interest)

    return InterestResponse(
        id=interest.id,
        profileId=sender_bio.id if sender_bio else interest.sender_user_id,
        status=payload.action,
        note=BilingualTextSchema(**interest.note) if interest.note else None,
        timestamp=format_relative_time(interest.updated_at),
    )
