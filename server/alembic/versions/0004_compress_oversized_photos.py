"""Compress oversized inline base64 photos in biodata_profiles

Revision ID: 0004_compress_oversized_photos
Revises: 0003_add_bootstrap_indexes
Create Date: 2026-12-13
"""

import json
from alembic import op
import sqlalchemy as sa

from app.services.blurred_assets import compress_photo_data_url

revision = "0004_compress_oversized_photos"
down_revision = "0003_add_bootstrap_indexes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    rows = bind.execute(
        sa.text("SELECT id, photos FROM biodata_profiles WHERE length(photos::text) > 65000")
    ).fetchall()
    for profile_id, photos in rows:
        if not isinstance(photos, list):
            continue
        compressed = [compress_photo_data_url(p) for p in photos]
        if compressed != photos:
            bind.execute(
                sa.text("UPDATE biodata_profiles SET photos = CAST(:photos AS jsonb) WHERE id = :id"),
                {"id": profile_id, "photos": json.dumps(compressed)},
            )


def downgrade() -> None:
    # Lossy image compression cannot be reversed
    pass
