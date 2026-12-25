
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.models.repository_import import RepositoryImport
from app.models.repository_file import RepositoryFile


router = APIRouter(
    prefix="/repositories",
    tags=["Repository Analysis"]
)


@router.get("/imports/{import_id}")
def get_import_status(
    import_id: int,
    db: Session = Depends(get_db)
):

    imported = db.get(RepositoryImport, import_id)

    if not imported:
        raise HTTPException(
            status_code=404,
            detail="Repository import not found."
        )

    return {
        "import_id": imported.id,
        "repository_id": imported.repository_id,
        "branch": imported.branch_name,
        "commit_sha": imported.commit_sha,

        "status": imported.status,

        "file_count": imported.file_count,
        "extracted_size_bytes": imported.extracted_size_bytes,

        "retention_policy": imported.retention_policy,
        "workspace_key": imported.workspace_key,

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
    db: Session = Depends(get_db)
):

    imported = db.get(RepositoryImport, import_id)

    if not imported:
        raise HTTPException(
            status_code=404,
            detail="Import not found."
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
    db: Session = Depends(get_db)
):

    imported = db.get(RepositoryImport, import_id)

    if not imported:
        raise HTTPException(
            status_code=404,
            detail="Import not found."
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