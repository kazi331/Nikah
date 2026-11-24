"""Initial NIKAH PostgreSQL schema

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-11-23
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("phone", sa.String(20), nullable=False, unique=True),
        sa.Column("onboarding_completed", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("profile_visibility", sa.String(24), nullable=False, server_default="visible"),
        sa.Column("photo_privacy", sa.String(24), nullable=False, server_default="everyone"),
        sa.Column("contact_privacy", sa.String(24), nullable=False, server_default="accepted_only"),
        sa.Column("discoverable_in_search", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("show_guardian_contact_first", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("phone_verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("biodata_reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("identity_verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_phone", "users", ["phone"], unique=True)

    op.create_table(
        "otp_codes",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("phone", sa.String(20), nullable=False),
        sa.Column("code_hash", sa.String(64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("consumed", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_otp_codes_phone", "otp_codes", ["phone"])

    op.create_table(
        "biodata_profiles",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("code", sa.String(20), nullable=False, unique=True),
        sa.Column("managed_by", sa.String(24), nullable=False, server_default="myself"),
        sa.Column("guardian_relation", sa.String(24), nullable=True),
        sa.Column("gender", sa.String(12), nullable=False, server_default="groom"),
        sa.Column("name", postgresql.JSONB(), nullable=False),
        sa.Column("privacy_display_name", postgresql.JSONB(), nullable=False),
        sa.Column("date_of_birth", sa.String(16), nullable=False),
        sa.Column("age", sa.Integer(), nullable=False),
        sa.Column("height_cm", sa.Integer(), nullable=False),
        sa.Column("blood_group", sa.String(8), nullable=False),
        sa.Column("marital_status", sa.String(24), nullable=False),
        sa.Column("religion", sa.String(24), nullable=False),
        sa.Column("division", sa.String(40), nullable=False),
        sa.Column("district", sa.String(40), nullable=False),
        sa.Column("upazila", sa.String(80), nullable=False),
        sa.Column("hometown", postgresql.JSONB(), nullable=False),
        sa.Column("current_location", postgresql.JSONB(), nullable=False),
        sa.Column("photos", postgresql.JSONB(), nullable=False),
        sa.Column("about", postgresql.JSONB(), nullable=False),
        sa.Column("education_level", sa.String(24), nullable=False),
        sa.Column("education_degree", postgresql.JSONB(), nullable=False),
        sa.Column("institution", postgresql.JSONB(), nullable=False),
        sa.Column("education_details", postgresql.JSONB(), nullable=False),
        sa.Column("ssc_year", sa.String(8), nullable=False, server_default=""),
        sa.Column("hsc_year", sa.String(8), nullable=False, server_default=""),
        sa.Column("profession_category", sa.String(40), nullable=False),
        sa.Column("profession_title", postgresql.JSONB(), nullable=False),
        sa.Column("organization", postgresql.JSONB(), nullable=False),
        sa.Column("career_details", postgresql.JSONB(), nullable=False),
        sa.Column("family_type", postgresql.JSONB(), nullable=False),
        sa.Column("father_occupation", postgresql.JSONB(), nullable=False),
        sa.Column("mother_occupation", postgresql.JSONB(), nullable=False),
        sa.Column("siblings_summary", postgresql.JSONB(), nullable=False),
        sa.Column("family_background", postgresql.JSONB(), nullable=False),
        sa.Column("guardian_name", postgresql.JSONB(), nullable=False),
        sa.Column("guardian_phone", sa.String(32), nullable=False, server_default=""),
        sa.Column("religious_practice_level", sa.String(24), nullable=False),
        sa.Column("prayer_habit", postgresql.JSONB(), nullable=False),
        sa.Column("religious_practices", postgresql.JSONB(), nullable=False),
        sa.Column("lifestyle", postgresql.JSONB(), nullable=False),
        sa.Column("dietary_preference", postgresql.JSONB(), nullable=False),
        sa.Column("smoking_habit", postgresql.JSONB(), nullable=False),
        sa.Column("partner_age_min", sa.Integer(), nullable=False, server_default="22"),
        sa.Column("partner_age_max", sa.Integer(), nullable=False, server_default="32"),
        sa.Column("partner_height_range", sa.String(32), nullable=False),
        sa.Column("partner_location_pref", sa.String(120), nullable=False),
        sa.Column("partner_expectations", postgresql.JSONB(), nullable=False),
        sa.Column("match_category", sa.String(24), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_biodata_profiles_code", "biodata_profiles", ["code"], unique=True)
    op.create_index("ix_biodata_discover", "biodata_profiles", ["gender", "division", "district", "age", "height_cm"])

    op.create_table(
        "shortlists",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("target_biodata_id", sa.String(36), sa.ForeignKey("biodata_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_id", "target_biodata_id", name="uq_shortlist_pair"),
    )

    op.create_table(
        "interests",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("sender_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("receiver_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("status", sa.String(20), nullable=False, server_default="pending"),
        sa.Column("note", postgresql.JSONB(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("sender_user_id", "receiver_user_id", name="uq_interest_pair"),
    )

    op.create_table(
        "conversations",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_a_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_b_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("guardian_included", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("user_a_id", "user_b_id", name="uq_conversation_pair"),
    )

    op.create_table(
        "messages",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("conversation_id", sa.String(36), sa.ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("sender_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "user_blocks",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("blocker_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("blocked_biodata_id", sa.String(36), sa.ForeignKey("biodata_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint("blocker_user_id", "blocked_biodata_id", name="uq_block_pair"),
    )

    op.create_table(
        "profile_reports",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("reporter_user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("reported_biodata_id", sa.String(36), sa.ForeignKey("biodata_profiles.id", ondelete="CASCADE"), nullable=False),
        sa.Column("reason", sa.String(64), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "notifications",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("type", sa.String(32), nullable=False),
        sa.Column("title", postgresql.JSONB(), nullable=False),
        sa.Column("body", postgresql.JSONB(), nullable=False),
        sa.Column("target_path", sa.String(120), nullable=False, server_default="/home"),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("notifications")
    op.drop_table("profile_reports")
    op.drop_table("user_blocks")
    op.drop_table("messages")
    op.drop_table("conversations")
    op.drop_table("interests")
    op.drop_table("shortlists")
    op.drop_table("biodata_profiles")
    op.drop_table("otp_codes")
    op.drop_table("users")
