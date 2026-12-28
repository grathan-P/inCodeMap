
from urllib.parse import urlencode

import httpx

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

from app.core.config import settings
from app.services.github_service import GitHubService

from fastapi import Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.github_installation import GitHubInstallation

from app.services.ingestion_service import IngestionService
from app.schemas.repository import RepositoryImportRequest

from app.models.repository import (
    Repository,
    InstallationRepository
)

from app.models.github_installation import GitHubInstallation

from sqlalchemy import select, func
from app.api.dependencies import get_current_user
from app.models.user import User

import secrets
import hmac

from fastapi import Request, Response

router = APIRouter(
    prefix="/github",
    tags=["GitHub Integration"]
)


state_serializer = URLSafeTimedSerializer(
    settings.GITHUB_STATE_SECRET,
    salt="github-installation"
)

def get_owned_installation(
    db: Session,
    installation_id: int,
    user_id: int
) -> GitHubInstallation:
    installation = db.scalar(
        select(GitHubInstallation).where(
            GitHubInstallation.installation_id == installation_id,
            GitHubInstallation.user_id == user_id,
            GitHubInstallation.is_connected.is_(True)
        )
    )

    if not installation:
        raise HTTPException(
            status_code=404,
            detail="Connected GitHub installation not found."
        )

    return installation

@router.delete("/installations/{installation_id}")
def disconnect_github_installation(
    installation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    installation = get_owned_installation(
        db,
        installation_id,
        current_user.id
    )

    installation.is_connected = False

    db.commit()

    return {
        "message": "GitHub installation disconnected locally.",
        "installation_id": installation_id,
        "workspaces_preserved": True
    }

@router.get("/installations")
def list_github_installations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    installations = db.scalars(
        select(GitHubInstallation)
        .where(
            GitHubInstallation.user_id == current_user.id,
            GitHubInstallation.is_connected.is_(True)
        )
        .order_by(
            GitHubInstallation.created_at.desc()
        )
    ).all()

    return {
        "total_count": len(installations),
        "installations": [
            {
                "id": installation.id,
                "installation_id": installation.installation_id,
                "account_login": installation.account_login,
                "account_type": installation.account_type,
                "target_type": installation.target_type,
                "is_suspended": installation.is_suspended,
                "created_at": installation.created_at,
                "updated_at": installation.updated_at
            }
            for installation in installations
        ]
    }


@router.get("/connect")
async def connect_github(current_user: User = Depends(get_current_user)):

    nonce = secrets.token_urlsafe(32)

    state = state_serializer.dumps({
        "purpose": "github_installation",
        "nonce": nonce
    })

    installation_url = (
        f"https://github.com/apps/"
        f"{settings.GITHUB_APP_SLUG}/installations/new?"
        f"{urlencode({'state': state})}"
    )

    response = RedirectResponse(
        url=installation_url,
        status_code=302
    )

    response.set_cookie(
        key="github_installation_state",
        value=nonce,
        httponly=True,
        secure=settings.APP_ENV == "production",
        samesite="lax",
        max_age=600,
        path="/api/v1/github/setup"
    )

    return response




@router.get("/setup")
async def github_setup(
    request: Request,
    installation_id: int = Query(...),
    setup_action: str = Query(...),
    state: str = Query(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    try:
        state_data = state_serializer.loads(
            state,
            max_age=600
        )

        cookie_nonce = request.cookies.get(
            "github_installation_state"
        )

        if (
            state_data.get("purpose") != "github_installation"
            or not cookie_nonce
            or not hmac.compare_digest(
                state_data.get("nonce", ""),
                cookie_nonce
            )
        ):
            installation.is_connected = True
            raise ValueError("Invalid installation state.")

    except (BadSignature, SignatureExpired, ValueError):
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired GitHub installation state."
        )

    if setup_action not in ("install", "update"):
        raise HTTPException(
            status_code=400,
            detail="Unsupported setup action."
        )

    try:
        details = await GitHubService.get_installation_details(
            installation_id
        )

        account = details["account"]

        installation = db.query(
            GitHubInstallation
        ).filter_by(
            installation_id=installation_id
        ).first()

        if (
            installation is not None
            and installation.user_id is not None
            and installation.user_id != current_user.id
        ):
            raise HTTPException(
                status_code=403,
                detail="This GitHub installation belongs to another user."
            )

        if installation is None:
            installation = GitHubInstallation(
                installation_id=installation_id,
                user_id=current_user.id,
                account_login=account["login"],
                account_type=account["type"],
                target_type=details.get("target_type"),
                is_suspended=bool(details.get("suspended_at"))
            )

            db.add(installation)

        else:
            installation.user_id = current_user.id
            installation.account_login = account["login"]
            installation.account_type = account["type"]
            installation.target_type = details.get("target_type")
            installation.is_suspended = bool(
                details.get("suspended_at")
            )

        db.commit()

        response = RedirectResponse(
            url=(
                f"{settings.FRONTEND_URL}/github/callback?"
                f"installation_id={installation_id}"
                f"&account={account['login']}"
                f"&setup_action={setup_action}"
                f"&status=success"
            ),
            status_code=302
        )

        response.delete_cookie(
            key="github_installation_state",
            path="/api/v1/github/setup"
        )

        return response

    except httpx.HTTPStatusError:
        db.rollback()
        return RedirectResponse(
            url=f"{settings.FRONTEND_URL}/github/callback?status=error",
            status_code=302
        )

    except Exception:
        db.rollback()
        raise


@router.get("/installations/{installation_id}/repositories")
async def list_installation_repositories(
    installation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_installation(
        db,
        installation_id,
        current_user.id
    )

    try:
        result = await GitHubService.get_installation_repositories(
            installation_id
        )

        repositories = [
            {
                "id": repo["id"],
                "name": repo["name"],
                "full_name": repo["full_name"],
                "private": repo["private"],
                "default_branch": repo["default_branch"],
                "html_url": repo["html_url"],
                "description": repo.get("description")
            }
            for repo in result.get("repositories", [])
        ]

        return {
            "total_count": len(repositories),
            "repositories": repositories
        }

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=exc.response.status_code,
            detail="GitHub rejected the installation request."
        )

    except (httpx.RequestError, FileNotFoundError) as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc)
        )


@router.post("/installations/{installation_id}/sync")
async def sync_installation_repositories(
    installation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_installation(
        db,
        installation_id,
        current_user.id
    )

    try:
        repositories = await GitHubService.sync_repositories(
            installation_id,
            db
        )

        return {
            "message": "Repositories synchronized successfully.",
            "total_count": len(repositories),
            "repositories": repositories
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        )

    except httpx.HTTPStatusError:
        db.rollback()
        raise HTTPException(
            status_code=502,
            detail="GitHub repository synchronization failed."
        )


@router.get(
    "/installations/{installation_id}/saved-repositories"
)
def get_saved_repositories(
    installation_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify installation ownership
    installation = get_owned_installation(
        db,
        installation_id,
        current_user.id
    )

    # Fetch saved repositories from local database
    repositories = db.scalars(
        select(Repository)
        .join(
            InstallationRepository,
            InstallationRepository.repository_id == Repository.id
        )
        .where(
            InstallationRepository.installation_id == installation.id
        )
        .order_by(
            Repository.full_name.asc()
        )
        .offset(skip)
        .limit(limit)
    ).all()

    # Count all saved repositories for this installation
    total = db.scalar(
        select(func.count(Repository.id))
        .select_from(Repository)
        .join(
            InstallationRepository,
            InstallationRepository.repository_id == Repository.id
        )
        .where(
            InstallationRepository.installation_id == installation.id
        )
    ) or 0

    return {
        "total": total,
        "skip": skip,
        "limit": limit,
        "repositories": [
            {
                "id": repo.id,
                "github_repo_id": repo.github_repo_id,
                "name": repo.name,
                "full_name": repo.full_name,
                "description": repo.description,
                "private": repo.private,
                "language": repo.language,
                "default_branch": repo.default_branch,
                "html_url": repo.html_url,
                "github_updated_at": repo.github_updated_at
            }
            for repo in repositories
        ]
    }


@router.post(
    "/installations/{installation_id}/repositories/{repository_id}/import"
)
async def import_github_repository(
    installation_id: int,
    repository_id: int,
    request: RepositoryImportRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    get_owned_installation(
        db,
        installation_id,
        current_user.id
    )

    try:
        result = await IngestionService.import_repository(
            db=db,
            installation_id=installation_id,
            repository_id=repository_id,
            branch=request.branch,
            retention_policy=request.retention_policy.value
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502,
            detail="GitHub API request failed."
        )

    except httpx.RequestError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to GitHub."
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Repository import failed."
        )