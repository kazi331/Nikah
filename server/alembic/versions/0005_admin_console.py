"""Add persisted admin controls, settings, and audit history.

Revision ID: 0005_admin_console
Revises: 0004_compress_oversized_photos
Create Date: 2026-12-13
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0005_admin_console"
down_revision = "0004_compress_oversized_photos"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table("admin_user_controls",
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("is_suspended", sa.Boolean(), server_default=sa.false(), nullable=False),
        sa.Column("previous_visibility", sa.String(24)),
        sa.Column("updated_by", sa.String(36), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"]), sa.PrimaryKeyConstraint("user_id"))
    op.create_table("admin_biodata_reviews",
        sa.Column("profile_id", sa.String(36), nullable=False),
        sa.Column("status", sa.String(16), server_default="pending", nullable=False),
        sa.Column("note", sa.String(500)), sa.Column("previous_visibility", sa.String(24)),
        sa.Column("reviewed_by", sa.String(36)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["profile_id"], ["biodata_profiles.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["reviewed_by"], ["users.id"]), sa.PrimaryKeyConstraint("profile_id"))
    op.create_table("admin_report_decisions",
        sa.Column("report_id", sa.String(36), nullable=False),
        sa.Column("status", sa.String(16), server_default="open", nullable=False),
        sa.Column("resolution_note", sa.String(500)), sa.Column("resolved_by", sa.String(36)),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["report_id"], ["profile_reports.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["resolved_by"], ["users.id"]), sa.PrimaryKeyConstraint("report_id"))
    op.create_table("admin_settings",
        sa.Column("key", sa.String(64), primary_key=True),
        sa.Column("value", postgresql.JSONB(), nullable=False), sa.Column("updated_by", sa.String(36)),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"]))
    op.create_table("admin_audit_logs",
        sa.Column("id", sa.String(36), primary_key=True), sa.Column("admin_user_id", sa.String(36), nullable=False),
        sa.Column("action", sa.String(64), nullable=False), sa.Column("entity_type", sa.String(32), nullable=False),
        sa.Column("entity_id", sa.String(36), nullable=False),
        sa.Column("details", postgresql.JSONB(), server_default="{}", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["admin_user_id"], ["users.id"], ondelete="CASCADE"))
    op.create_index("ix_admin_audit_logs_admin_user_id", "admin_audit_logs", ["admin_user_id"])
    op.create_index("ix_admin_audit_logs_created_at", "admin_audit_logs", ["created_at"])
    op.execute("INSERT INTO admin_settings (key, value) VALUES ('discovery_enabled', 'true'::jsonb), ('require_biodata_review', 'false'::jsonb)")


def downgrade() -> None:
    op.drop_index("ix_admin_audit_logs_created_at", table_name="admin_audit_logs")
    op.drop_index("ix_admin_audit_logs_admin_user_id", table_name="admin_audit_logs")
    op.drop_table("admin_audit_logs")
    op.drop_table("admin_settings")
    op.drop_table("admin_report_decisions")
    op.drop_table("admin_biodata_reviews")
    op.drop_table("admin_user_controls")
