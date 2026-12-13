from datetime import datetime, timezone
from typing import Optional
import uuid

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    phone: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    onboarding_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Privacy preferences
    profile_visibility: Mapped[str] = mapped_column(String(24), default="visible", nullable=False)
    photo_privacy: Mapped[str] = mapped_column(String(24), default="everyone", nullable=False)
    require_login_for_photos: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    contact_privacy: Mapped[str] = mapped_column(String(24), default="accepted_only", nullable=False)
    discoverable_in_search: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    show_guardian_contact_first: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Independent verification timestamps (never conflated)
    phone_verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    biodata_reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    identity_verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    biodata: Mapped[Optional["BiodataProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class OtpCode(Base):
    __tablename__ = "otp_codes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    phone: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    code_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    consumed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class BiodataProfile(Base):
    __tablename__ = "biodata_profiles"
    __table_args__ = (
        Index("ix_biodata_discover", "gender", "division", "district", "age", "height_cm"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)

    managed_by: Mapped[str] = mapped_column(String(24), default="myself", nullable=False)
    guardian_relation: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    gender: Mapped[str] = mapped_column(String(12), default="groom", nullable=False)

    # Bilingual JSONB fields: {"en": "...", "bn": "..."}
    name: Mapped[dict] = mapped_column(JSONB, nullable=False)
    privacy_display_name: Mapped[dict] = mapped_column(JSONB, nullable=False)

    date_of_birth: Mapped[str] = mapped_column(String(16), default="1997-01-01", nullable=False)
    age: Mapped[int] = mapped_column(Integer, default=26, nullable=False)
    height_cm: Mapped[int] = mapped_column(Integer, default=168, nullable=False)
    blood_group: Mapped[str] = mapped_column(String(8), default="B+", nullable=False)
    marital_status: Mapped[str] = mapped_column(String(24), default="unmarried", nullable=False)
    religion: Mapped[str] = mapped_column(String(24), default="islam", nullable=False)

    division: Mapped[str] = mapped_column(String(40), default="dhaka", nullable=False)
    district: Mapped[str] = mapped_column(String(40), default="dhaka", nullable=False)
    upazila: Mapped[str] = mapped_column(String(80), default="Dhanmondi", nullable=False)
    hometown: Mapped[dict] = mapped_column(JSONB, nullable=False)
    current_location: Mapped[dict] = mapped_column(JSONB, nullable=False)

    photos: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    about: Mapped[dict] = mapped_column(JSONB, nullable=False)

    education_level: Mapped[str] = mapped_column(String(24), default="honours", nullable=False)
    education_degree: Mapped[dict] = mapped_column(JSONB, nullable=False)
    institution: Mapped[dict] = mapped_column(JSONB, nullable=False)
    education_details: Mapped[dict] = mapped_column(JSONB, nullable=False)
    ssc_year: Mapped[str] = mapped_column(String(8), default="", nullable=False)
    hsc_year: Mapped[str] = mapped_column(String(8), default="", nullable=False)

    profession_category: Mapped[str] = mapped_column(String(40), default="software", nullable=False)
    profession_title: Mapped[dict] = mapped_column(JSONB, nullable=False)
    organization: Mapped[dict] = mapped_column(JSONB, nullable=False)
    career_details: Mapped[dict] = mapped_column(JSONB, nullable=False)

    family_type: Mapped[dict] = mapped_column(JSONB, nullable=False)
    father_occupation: Mapped[dict] = mapped_column(JSONB, nullable=False)
    mother_occupation: Mapped[dict] = mapped_column(JSONB, nullable=False)
    siblings_summary: Mapped[dict] = mapped_column(JSONB, nullable=False)
    family_background: Mapped[dict] = mapped_column(JSONB, nullable=False)

    guardian_name: Mapped[dict] = mapped_column(JSONB, nullable=False)
    guardian_phone: Mapped[str] = mapped_column(String(32), default="", nullable=False)

    religious_practice_level: Mapped[str] = mapped_column(String(24), default="moderate", nullable=False)
    prayer_habit: Mapped[dict] = mapped_column(JSONB, nullable=False)
    religious_practices: Mapped[dict] = mapped_column(JSONB, nullable=False)

    lifestyle: Mapped[dict] = mapped_column(JSONB, nullable=False)
    dietary_preference: Mapped[dict] = mapped_column(JSONB, nullable=False)
    smoking_habit: Mapped[dict] = mapped_column(JSONB, nullable=False)

    partner_age_min: Mapped[int] = mapped_column(Integer, default=22, nullable=False)
    partner_age_max: Mapped[int] = mapped_column(Integer, default=32, nullable=False)
    partner_height_range: Mapped[str] = mapped_column(String(32), default="5' 2\" - 6' 0\"", nullable=False)
    partner_location_pref: Mapped[str] = mapped_column(String(120), default="Bangladesh", nullable=False)
    partner_expectations: Mapped[dict] = mapped_column(JSONB, nullable=False)

    match_category: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="biodata")


class Shortlist(Base):
    __tablename__ = "shortlists"
    __table_args__ = (UniqueConstraint("user_id", "target_biodata_id", name="uq_shortlist_pair"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    target_biodata_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("biodata_profiles.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Interest(Base):
    __tablename__ = "interests"
    __table_args__ = (UniqueConstraint("sender_user_id", "receiver_user_id", name="uq_interest_pair"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    sender_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    receiver_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False)  # pending|accepted|declined
    note: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class Conversation(Base):
    __tablename__ = "conversations"
    __table_args__ = (UniqueConstraint("user_a_id", "user_b_id", name="uq_conversation_pair"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_a_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_b_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    guardian_included: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    messages: Mapped[list["Message"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan", order_by="Message.created_at"
    )


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    conversation_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sender_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    conversation: Mapped["Conversation"] = relationship(back_populates="messages")


class UserBlock(Base):
    __tablename__ = "user_blocks"
    __table_args__ = (UniqueConstraint("blocker_user_id", "blocked_biodata_id", name="uq_block_pair"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    blocker_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    blocked_biodata_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("biodata_profiles.id", ondelete="CASCADE"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ProfileReport(Base):
    __tablename__ = "profile_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    reporter_user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    reported_biodata_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("biodata_profiles.id", ondelete="CASCADE"), nullable=False
    )
    reason: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    title: Mapped[dict] = mapped_column(JSONB, nullable=False)
    body: Mapped[dict] = mapped_column(JSONB, nullable=False)
    target_path: Mapped[str] = mapped_column(String(120), default="/home", nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
