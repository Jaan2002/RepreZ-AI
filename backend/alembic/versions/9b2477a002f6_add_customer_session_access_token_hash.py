"""add customer session access token hash

Revision ID: 9b2477a002f6
Revises: 6e8db4e0374c
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "9b2477a002f6"
down_revision: Union[str, Sequence[str], None] = "6e8db4e0374c"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "customer_sessions",
        sa.Column("access_token_hash", sa.String(length=64), nullable=True),
    )
    op.create_index(
        op.f("ix_customer_sessions_access_token_hash"),
        "customer_sessions",
        ["access_token_hash"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_customer_sessions_access_token_hash"),
        table_name="customer_sessions",
    )
    op.drop_column("customer_sessions", "access_token_hash")