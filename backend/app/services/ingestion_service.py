
import asyncio
import shutil
import stat
import tempfile
import uuid
import zipfile

from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from urllib.parse import quote

import httpx

from sqlalchemy import select

from app.core.config import settings
from app.models.github_installation import GitHubInstallation
from app.models.repository import (
    Repository,
    InstallationRepository
)
from app.models.repository_import import RepositoryImport
from app.services.github_service import (
    GitHubService,
    GITHUB_API
)

from app.services.repository_scanner import RepositoryScanner
from app.models.repository_file import RepositoryFile
# from app.services.cleanup_service import WorkspaceCleanupService

class IngestionService:

    @staticmethod
    def extract_archive(
        archive_path: Path,
        destination: Path
    ) -> dict:

        destination.mkdir(parents=True, exist_ok=False)

        file_count = 0
        total_size = 0

        try:
            with zipfile.ZipFile(archive_path, "r") as archive:

                entries = archive.infolist()

                if len(entries) > settings.MAX_ARCHIVE_FILES:
                    raise ValueError("Too many files in archive.")

                root_directory = destination.resolve()

                for entry in entries:

                    raw_name = entry.filename

                    if "\\" in raw_name:
                        raise ValueError(
                            "Invalid archive path."
                        )

                    relative_path = PurePosixPath(raw_name)

                    if (
                        relative_path.is_absolute()
                        or ".." in relative_path.parts
                        or not relative_path.parts
                    ):
                        raise ValueError(
                            "Unsafe archive path detected."
                        )

                    # GitHub ZIP archives contain one
                    # common root directory.
                    if len(relative_path.parts) <= 1:
                        continue

                    relative_path = PurePosixPath(
                        *relative_path.parts[1:]
                    )

                    if not relative_path.parts:
                        continue

                    mode = entry.external_attr >> 16

                    if stat.S_ISLNK(mode):
                        raise ValueError(
                            "Symbolic links are not permitted."
                        )

                    if entry.is_dir():
                        continue

                    if entry.file_size > settings.MAX_SINGLE_FILE_BYTES:
                        raise ValueError(
                            "File exceeds individual size limit."
                        )

                    total_size += entry.file_size

                    if total_size > settings.MAX_EXTRACTED_BYTES:
                        raise ValueError(
                            "Extracted archive exceeds size limit."
                        )

                    target = destination.joinpath(
                        *relative_path.parts
                    )

                    resolved_target = target.resolve()

                    try:
                        resolved_target.relative_to(
                            root_directory
                        )
                    except ValueError:
                        raise ValueError(
                            "Archive path escapes workspace."
                        )

                    target.parent.mkdir(
                        parents=True,
                        exist_ok=True
                    )

                    # Never overwrite an existing file.
                    if target.exists():
                        raise ValueError(
                            "Duplicate archive file path."
                        )

                    with archive.open(entry, "r") as source:
                        with target.open("xb") as output:
                            shutil.copyfileobj(
                                source,
                                output,
                                length=1024 * 1024
                            )

                    file_count += 1

            return {
                "file_count": file_count,
                "total_size": total_size
            }

        except Exception:
            shutil.rmtree(
                destination,
                ignore_errors=True
            )
            raise

    @classmethod
    async def import_repository(
        cls,
        db,
        installation_id: int,
        repository_id: int,
        branch: str | None,
        retention_policy: str
    ) -> dict:

        installation = db.scalar(
            select(GitHubInstallation).where(
                GitHubInstallation.installation_id
                == installation_id
            )
        )

        if not installation:
            raise ValueError("Installation not found.")

        if installation.is_suspended:
            raise ValueError("GitHub installation is suspended.")

        repository = db.get(Repository, repository_id)

        if not repository:
            raise ValueError("Repository not found.")

        association = db.get(
            InstallationRepository,
            (installation.id, repository.id)
        )

        if not association:
            raise ValueError(
                "Repository is not accessible through this installation."
            )

        selected_branch = branch or repository.default_branch

        workspace_key = str(uuid.uuid4())

        import_record = RepositoryImport(
            repository_id=repository.id,
            installation_id=installation.id,
            branch_name=selected_branch,
            workspace_key=workspace_key,
            retention_policy=retention_policy,
            status="pending",
            cleanup_status="not_required",
            cleanup_attempts=0,
        )

        db.add(import_record)
        db.commit()
        db.refresh(import_record)

        workspace_root = settings.workspace_root

        workspace_root.mkdir(
            parents=True,
            exist_ok=True
        )

        archive_path = None
        destination = workspace_root / workspace_key

        try:
            token_data = await GitHubService.create_installation_token(
                installation_id
            )

            token = token_data["token"]

            headers = {
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28"
            }

            async with httpx.AsyncClient(
                timeout=120.0,
                follow_redirects=True
            ) as client:

                encoded_branch = quote(
                    selected_branch,
                    safe=""
                )

                # Retrieve the exact commit SHA.
                commit_response = await client.get(
                    f"{GITHUB_API}/repos/"
                    f"{repository.full_name}/commits/"
                    f"{encoded_branch}",
                    headers=headers
                )

                commit_response.raise_for_status()

                commit_sha = commit_response.json()["sha"]

                # Download repository archive.
                archive_url = (
                    f"{GITHUB_API}/repos/"
                    f"{repository.full_name}/zipball/"
                    f"{encoded_branch}"
                )

                with tempfile.NamedTemporaryFile(
                    dir=workspace_root,
                    suffix=".zip",
                    delete=False
                ) as temp_file:

                    archive_path = Path(temp_file.name)

                total_downloaded = 0

                async with client.stream(
                    "GET",
                    archive_url,
                    headers=headers
                ) as response:

                    response.raise_for_status()

                    content_length = response.headers.get(
                        "content-length"
                    )

                    if (
                        content_length
                        and int(content_length)
                        > settings.MAX_ARCHIVE_BYTES
                    ):
                        raise ValueError(
                            "Repository archive is too large."
                        )

                    with archive_path.open("wb") as output:

                        async for chunk in response.aiter_bytes(
                            chunk_size=1024 * 1024
                        ):

                            total_downloaded += len(chunk)

                            if (
                                total_downloaded
                                > settings.MAX_ARCHIVE_BYTES
                            ):
                                raise ValueError(
                                    "Repository archive exceeds size limit."
                                )

                            output.write(chunk)

            db.commit()

            import_record.status = "extracting"
            import_record.commit_sha = commit_sha
            db.commit()

            extraction_result = await asyncio.to_thread(
                cls.extract_archive,
                archive_path,
                destination
            )

            
            import_record.status = "indexing"
            db.commit()

            file_records = await asyncio.to_thread(
                RepositoryScanner.scan_repository,
                destination,
                import_record.id
            )

            try:
                db.add_all(file_records)

                import_record.file_count = len(file_records)

                import_record.extracted_size_bytes = sum(
                    record.size_bytes for record in file_records
                )

                import_record.indexed_at = datetime.now(timezone.utc)

                import_record.status = "completed"

                import_record.completed_at = datetime.now(
                    timezone.utc
                )

                if retention_policy == "delete_after_analysis":
                    import_record.cleanup_status = "waiting_for_analysis"
                else:
                    import_record.cleanup_status = "not_required"

                db.commit()

            except Exception:
                db.rollback()
                raise

            # WorkspaceCleanupService.cleanup_after_analysis(
            #     db=db,
            #     import_id=import_record.id,
            # )

            return {
                "import_id": import_record.id,
                "repository": repository.full_name,
                "branch": selected_branch,
                "commit_sha": commit_sha,
                "workspace_key": workspace_key,
                "file_count": len(file_records),
                "extracted_size": import_record.extracted_size_bytes,
                "status": "completed"
            }

        except Exception as exc:

            db.rollback()

            failed_import = db.get(
                RepositoryImport,
                import_record.id
            )

            if failed_import:
                failed_import.status = "failed"
                failed_import.error_message = str(exc)[:2000]

                failed_import.cleanup_status = "in_progress"
                failed_import.cleanup_attempts += 1

                db.commit()

            try:
                root = settings.workspace_root.resolve()
                safe_destination = destination.resolve()

                if (
                    safe_destination.parent != root
                    or safe_destination == root
                    or destination.is_symlink()
                ):
                    raise ValueError(
                        "Unsafe workspace cleanup path."
                    )

                if destination.exists():
                    shutil.rmtree(destination)

                failed_import = db.get(
                    RepositoryImport,
                    import_record.id
                )

                if failed_import:
                    failed_import.cleanup_status = "completed"
                    failed_import.cleaned_at = datetime.now(
                        timezone.utc
                    )
                    failed_import.cleanup_error = None

                    db.commit()

            except Exception as cleanup_exc:

                db.rollback()

                failed_import = db.get(
                    RepositoryImport,
                    import_record.id
                )

                if failed_import:
                    failed_import.cleanup_status = "failed"
                    failed_import.cleanup_error = str(
                        cleanup_exc
                    )[:2000]

                    db.commit()

            raise

        finally:

            if archive_path and archive_path.exists():
                archive_path.unlink()
