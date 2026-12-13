"""Add require_login_for_photos to users

Revision ID: 0002_require_login_photos
Revises: 0001_initial_schema
Create Date: 2026-12-13
"""

from alembic import op
import sqlalchemy as sa

revision = "0002_require_login_photos"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "require_login_for_photos",
            sa.Boolean(),
            nullable=False,
            server_default="true",
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "require_login_for_photos")
