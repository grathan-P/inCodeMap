
from enum import Enum

from pydantic import BaseModel, Field


class RetentionPolicy(str, Enum):
    KEEP_UNTIL_DELETED = "keep_until_deleted"
    DELETE_AFTER_ANALYSIS = "delete_after_analysis"


class RepositoryImportRequest(BaseModel):

    branch: str | None = Field(
        default=None,
        min_length=1,
        max_length=255
    )

    retention_policy: RetentionPolicy = (
        RetentionPolicy.KEEP_UNTIL_DELETED
    )
