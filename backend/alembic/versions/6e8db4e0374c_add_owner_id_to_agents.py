
"""add owner id to agents

Revision ID: 6e8db4e0374c
Revises: d0a0949ca0d5
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "6e8db4e0374c"
down_revision: Union[str, Sequence[str], None] = "d0a0949ca0d5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "agents",
        sa.Column("owner_id", sa.Uuid(), nullable=True),
    )
    op.create_index(
        op.f("ix_agents_owner_id"),
        "agents",
        ["owner_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_agents_owner_id"),
        table_name="agents",
    )
    op.drop_column("agents", "owner_id")
