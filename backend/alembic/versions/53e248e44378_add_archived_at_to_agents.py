"""add archived_at to agents

Revision ID: 53e248e44378
Revises: 9b2477a002f6
Create Date: 2026-11-24 19:32:48.238756

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '53e248e44378'
down_revision: Union[str, Sequence[str], None] = '9b2477a002f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "agents",
        sa.Column(
            "archived_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
    )


def downgrade() -> None:
    op.drop_column("agents", "archived_at")


