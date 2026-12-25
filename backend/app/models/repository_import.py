
from datetime import datetime

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
    BigInteger,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class RepositoryImport(Base):
    __tablename__ = "repository_imports"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    repository_id: Mapped[int] = mapped_column(
        ForeignKey("repositories.id", ondelete="CASCADE"),
        nullable=False
    )

    installation_id: Mapped[int] = mapped_column(
        ForeignKey("github_installations.id"),
        nullable=False
    )

    branch_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    commit_sha: Mapped[str | None] = mapped_column(
        String(64),
        nullable=True
    )

    workspace_key: Mapped[str] = mapped_column(
        String(36),
        unique=True,
        nullable=False
    )

    retention_policy: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(50),
        default="pending",
        nullable=False
    )

    error_message: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    file_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    extracted_size_bytes: Mapped[int] = mapped_column(
        BigInteger,
        default=0,
        nullable=False
    )

    indexed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    cleanup_status: Mapped[str] = mapped_column(
        String(50),
        default="not_required",
        nullable=False
    )

    cleanup_attempts: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    cleanup_error: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    cleaned_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    cleanup_status: Mapped[str] = mapped_column(
        String(50),
        default="not_required",
        server_default=text("'not_required'"),
        nullable=False
    )

    cleanup_attempts: Mapped[int] = mapped_column(
        Integer,
        default=0,
        server_default=text("0"),
        nullable=False
    )
