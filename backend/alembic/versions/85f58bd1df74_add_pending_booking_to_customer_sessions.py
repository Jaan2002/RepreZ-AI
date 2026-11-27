"""add pending booking to customer sessions

Revision ID: 85f58bd1df74
Revises: eb36879abd70
Create Date: 2026-11-27 12:53:21.049943

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '85f58bd1df74'
down_revision: Union[str, Sequence[str], None] = 'eb36879abd70'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None



def upgrade() -> None:
    op.add_column(
        "customer_sessions",
        sa.Column("pending_booking", sa.JSON(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("customer_sessions", "pending_booking")
