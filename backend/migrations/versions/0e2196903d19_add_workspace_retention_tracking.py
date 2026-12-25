"""add workspace retention tracking

Revision ID: 0e2196903d19
Revises: 6135d05c2124
Create Date: 2026-12-25 10:35:46.114308

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0e2196903d19'
down_revision: Union[str, Sequence[str], None] = '6135d05c2124'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add nullable columns first so existing rows remain valid.
    op.add_column(
        "repository_imports",
        sa.Column("cleanup_status", sa.String(50), nullable=True)
    )

    op.add_column(
        "repository_imports",
        sa.Column("cleanup_attempts", sa.Integer(), nullable=True)
    )

    op.add_column(
        "repository_imports",
        sa.Column("cleanup_error", sa.Text(), nullable=True)
    )

    op.add_column(
        "repository_imports",
        sa.Column("cleaned_at", sa.DateTime(timezone=True), nullable=True)
    )

    # Initialize existing records according to their current state.
    op.execute("""
        UPDATE repository_imports
        SET cleanup_status = CASE
            WHEN status = 'failed' THEN 'not_applicable'
            WHEN retention_policy = 'delete_after_analysis'
                THEN 'waiting_for_analysis'
            ELSE 'not_required'
        END,
        cleanup_attempts = 0
    """)

    # Enforce defaults and non-null constraints.
    op.alter_column(
        "repository_imports",
        "cleanup_status",
        existing_type=sa.String(50),
        nullable=False,
        server_default="not_required"
    )

    op.alter_column(
        "repository_imports",
        "cleanup_attempts",
        existing_type=sa.Integer(),
        nullable=False,
        server_default="0"
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("repository_imports", "cleaned_at")
    op.drop_column("repository_imports", "cleanup_error")
    op.drop_column("repository_imports", "cleanup_attempts")
    op.drop_column("repository_imports", "cleanup_status")
