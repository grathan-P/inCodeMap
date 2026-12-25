
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Boolean,
    func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class RepositoryFile(Base):
    __tablename__ = "repository_files"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    import_id: Mapped[int] = mapped_column(
        ForeignKey("repository_imports.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    relative_path: Mapped[str] = mapped_column(
        String(2000),
        nullable=False
    )

    filename: Mapped[str] = mapped_column(
        String(500),
        nullable=False
    )

    extension: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        default=""
    )

    language: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    category: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    size_bytes: Mapped[int] = mapped_column(
        BigInteger,
        nullable=False
    )

    is_binary: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
