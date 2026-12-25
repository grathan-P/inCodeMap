
import shutil
import uuid

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.repository_import import RepositoryImport


class WorkspaceCleanupService:

    @staticmethod
    def _get_safe_workspace_path(workspace_key: str):
        """
        Resolve and validate a workspace path.
        Never allow deletion outside WORKSPACE_ROOT.
        """

        try:
            uuid.UUID(workspace_key)
        except (ValueError, TypeError):
            raise ValueError("Invalid workspace key.")

        root = settings.workspace_root.resolve()

        workspace = (root / workspace_key).resolve()

        if workspace.parent != root:
            raise ValueError("Workspace path escapes workspace root.")

        if workspace == root:
            raise ValueError("Cannot delete workspace root.")

        return root, workspace

    @classmethod
    def cleanup_after_analysis(
        cls,
        db: Session,
        import_id: int,
    ) -> dict:
        """
        Delete a workspace only after successful analysis.

        This method must only be called by the analysis
        workflow after it has successfully completed.
        """

        imported = db.get(RepositoryImport, import_id)

        if not imported:
            raise ValueError("Repository import not found.")

        if imported.status != "completed":
            raise ValueError(
                "Cannot clean up a repository that has not completed importing."
            )

        if imported.retention_policy == "keep_until_deleted":
            return {
                "import_id": imported.id,
                "cleanup_status": "not_required",
                "message": "Workspace retention policy requires permanent retention."
            }

        if imported.retention_policy != "delete_after_analysis":
            raise ValueError("Unsupported retention policy.")

        if imported.cleanup_status == "completed":
            return {
                "import_id": imported.id,
                "cleanup_status": "completed",
                "message": "Workspace was already cleaned."
            }

        if imported.cleanup_status == "in_progress":
            raise ValueError("Workspace cleanup is already in progress.")

        imported.cleanup_status = "in_progress"
        imported.cleanup_attempts += 1
        imported.cleanup_error = None

        db.commit()

        try:
            root, workspace = cls._get_safe_workspace_path(
                imported.workspace_key
            )

            # Refuse to delete a symbolic link.
            if workspace.is_symlink():
                raise ValueError("Workspace cannot be a symbolic link.")

            if workspace.exists():
                if not workspace.is_dir():
                    raise ValueError("Workspace path is not a directory.")

                shutil.rmtree(workspace)

            imported.cleanup_status = "completed"
            imported.cleanup_error = None
            imported.cleaned_at = datetime.now(timezone.utc)

            db.commit()

            return {
                "import_id": imported.id,
                "cleanup_status": "completed",
                "message": "Workspace cleaned successfully."
            }

        except Exception as exc:
            db.rollback()

            imported = db.get(RepositoryImport, import_id)

            imported.cleanup_status = "failed"
            imported.cleanup_error = str(exc)[:2000]

            db.commit()

            raise
