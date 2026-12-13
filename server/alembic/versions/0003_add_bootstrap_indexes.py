"""Add indexes for fast bootstrap and user-scoped queries

Revision ID: 0003_add_bootstrap_indexes
Revises: 0002_require_login_photos
Create Date: 2026-12-13
"""

from alembic import op

revision = "0003_add_bootstrap_indexes"
down_revision = "0002_require_login_photos"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_index("ix_shortlists_user_id", "shortlists", ["user_id"], if_not_exists=True)
    op.create_index("ix_interests_sender_user_id", "interests", ["sender_user_id"], if_not_exists=True)
    op.create_index("ix_interests_receiver_user_id", "interests", ["receiver_user_id"], if_not_exists=True)
    op.create_index("ix_conversations_user_a_id", "conversations", ["user_a_id"], if_not_exists=True)
    op.create_index("ix_conversations_user_b_id", "conversations", ["user_b_id"], if_not_exists=True)
    op.create_index("ix_messages_conversation_id", "messages", ["conversation_id"], if_not_exists=True)
    op.create_index("ix_user_blocks_blocker_user_id", "user_blocks", ["blocker_user_id"], if_not_exists=True)
    op.create_index("ix_notifications_user_id", "notifications", ["user_id"], if_not_exists=True)


def downgrade() -> None:
    op.drop_index("ix_notifications_user_id", table_name="notifications", if_exists=True)
    op.drop_index("ix_user_blocks_blocker_user_id", table_name="user_blocks", if_exists=True)
    op.drop_index("ix_messages_conversation_id", table_name="messages", if_exists=True)
    op.drop_index("ix_conversations_user_b_id", table_name="conversations", if_exists=True)
    op.drop_index("ix_conversations_user_a_id", table_name="conversations", if_exists=True)
    op.drop_index("ix_interests_receiver_user_id", table_name="interests", if_exists=True)
    op.drop_index("ix_interests_sender_user_id", table_name="interests", if_exists=True)
    op.drop_index("ix_shortlists_user_id", table_name="shortlists", if_exists=True)
