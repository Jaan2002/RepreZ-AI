
"""add booking approval setting to agents

Revision ID: f36c22a7ceb4
Revises: 85f58bd1df74
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "f36c22a7ceb4"
down_revision: Union[str, Sequence[str], None] = "85f58bd1df74"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "agents",
        sa.Column(
            "booking_requires_approval",
            sa.Boolean(),
            server_default=sa.false(),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("agents", "booking_requires_approval")
