
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.api.dependencies import get_current_user

from app.models.user import User
from app.models.github_installation import GitHubInstallation
from app.models.repository_import import RepositoryImport
from app.models.repository_file import RepositoryFile


router = APIRouter(
    prefix="/repositories",
    tags=["Repository Analysis"]
)


def get_owned_import(
    db: Session,
    import_id: int,
    user_id: int
) -> RepositoryImport:

    imported = db.scalar(
        select(RepositoryImport)
        .join(
            GitHubInstallation,
            RepositoryImport.installation_id == GitHubInstallation.id
        )
        .where(
            RepositoryImport.id == import_id,
            GitHubInstallation.user_id == user_id
        )
    )

    if not imported:
        raise HTTPException(
            status_code=404,
            detail="Repository import not found."
        )

    return imported


@router.get("/imports")
def list_repository_imports(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    query = (
        select(RepositoryImport)
        .join(
            GitHubInstallation,
            RepositoryImport.installation_id == GitHubInstallation.id
        )
        .where(
            GitHubInstallation.user_id == current_user.id
        )
        .order_by(RepositoryImport.created_at.desc())
        .offset(skip)
        .limit(limit)
    )

    records = db.scalars(query).all()

    total = db.scalar(
        select(func.count(RepositoryImport.id))
        .join(
            GitHubInstallation,
            RepositoryImport.installation_id == GitHubInstallation.id
        )
        .where(
            GitHubInstallation.user_id == current_user.id
        )
    )

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "imports": [
            {
                "import_id": record.id,
                "repository_id": record.repository_id,
                "installation_id": record.installation_id,
                "branch": record.branch_name,
                "commit_sha": record.commit_sha,
                "status": record.status,
                "file_count": record.file_count,
                "extracted_size_bytes": record.extracted_size_bytes,
                "retention_policy": record.retention_policy,
                "cleanup_status": record.cleanup_status,
                "created_at": record.created_at,
                "completed_at": record.completed_at
            }
            for record in records
        ]
    }


@router.get("/imports/{import_id}")
def get_import_status(
    import_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    imported = get_owned_import(
        db,
        import_id,
        current_user.id
    )

    return {
        "import_id": imported.id,
        "repository_id": imported.repository_id,
        "installation_id": imported.installation_id,
        "branch": imported.branch_name,
        "commit_sha": imported.commit_sha,
        "status": imported.status,
        "file_count": imported.file_count,
        "extracted_size_bytes": imported.extracted_size_bytes,
        "retention_policy": imported.retention_policy,
        "cleanup": {
            "status": imported.cleanup_status,
            "attempts": imported.cleanup_attempts,
            "error": imported.cleanup_error,
            "cleaned_at": imported.cleaned_at,
        },
        "created_at": imported.created_at,
        "completed_at": imported.completed_at,
    }


@router.get("/imports/{import_id}/files")
def get_repository_files(
    import_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    get_owned_import(
        db,
        import_id,
        current_user.id
    )

    query = (
        select(RepositoryFile)
        .where(RepositoryFile.import_id == import_id)
        .order_by(RepositoryFile.relative_path)
        .offset(skip)
        .limit(limit)
    )

    records = db.scalars(query).all()

    total = db.scalar(
        select(func.count())
        .select_from(RepositoryFile)
        .where(RepositoryFile.import_id == import_id)
    )

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "files": [
            {
                "id": record.id,
                "path": record.relative_path,
                "filename": record.filename,
                "extension": record.extension,
                "language": record.language,
                "category": record.category,
                "size_bytes": record.size_bytes,
                "is_binary": record.is_binary
            }
            for record in records
        ]
    }


@router.get("/imports/{import_id}/statistics")
def get_repository_statistics(
    import_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    imported = get_owned_import(
        db,
        import_id,
        current_user.id
    )

    language_stats = db.execute(
        select(
            RepositoryFile.language,
            func.count(RepositoryFile.id)
        )
        .where(
            RepositoryFile.import_id == import_id,
            RepositoryFile.language.is_not(None),
            RepositoryFile.is_binary.is_(False)
        )
        .group_by(RepositoryFile.language)
        .order_by(func.count(RepositoryFile.id).desc())
    ).all()

    category_stats = db.execute(
        select(
            RepositoryFile.category,
            func.count(RepositoryFile.id)
        )
        .where(
            RepositoryFile.import_id == import_id
        )
        .group_by(RepositoryFile.category)
    ).all()

    return {
        "import_id": import_id,
        "total_files": imported.file_count,
        "total_size_bytes": imported.extracted_size_bytes,
        "languages": [
            {
                "name": language,
                "file_count": count
            }
            for language, count in language_stats
        ],
        "categories": [
            {
                "name": category,
                "file_count": count
            }
            for category, count in category_stats
        ]
    }
