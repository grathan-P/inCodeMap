
import time

import jwt
import httpx

from app.core.config import settings


GITHUB_API = "https://api.github.com"


class GitHubService:

    @staticmethod
    def generate_app_jwt() -> str:
        private_key_path = settings.github_private_key_path

        if not private_key_path.is_file():
            raise FileNotFoundError(
                "GitHub App private key was not found."
            )

        private_key = private_key_path.read_text(
            encoding="utf-8"
        )

        now = int(time.time())

        payload = {
            "iat": now - 60,
            "exp": now + 540,
            "iss": settings.GITHUB_APP_ID
        }

        return jwt.encode(
            payload,
            private_key,
            algorithm="RS256"
        )

    @classmethod
    async def create_installation_token(
        cls,
        installation_id: int
    ) -> dict:

        app_jwt = cls.generate_app_jwt()

        headers = {
            "Authorization": f"Bearer {app_jwt}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }

        async with httpx.AsyncClient(timeout=30.0) as client:

            response = await client.post(
                f"{GITHUB_API}/app/installations/"
                f"{installation_id}/access_tokens",
                headers=headers
            )

            response.raise_for_status()

            return response.json()

    @classmethod
    async def get_installation_repositories(
        cls,
        installation_id: int
    ) -> dict:

        token_data = await cls.create_installation_token(
            installation_id
        )

        installation_token = token_data["token"]

        headers = {
            "Authorization": f"Bearer {installation_token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }

        async with httpx.AsyncClient(timeout=30.0) as client:

            response = await client.get(
                f"{GITHUB_API}/installation/repositories",
                headers=headers
            )

            response.raise_for_status()

            return response.json()

    @classmethod
    async def get_installation_details(
        cls,
        installation_id: int
    ) -> dict:

        app_jwt = cls.generate_app_jwt()

        headers = {
            "Authorization": f"Bearer {app_jwt}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                f"{GITHUB_API}/app/installations/{installation_id}",
                headers=headers
            )

            response.raise_for_status()
            return response.json()

    
    @classmethod
    async def sync_repositories(
        cls,
        installation_id: int,
        db
    ) -> list[dict]:

        from sqlalchemy import select
        from app.models.github_installation import GitHubInstallation
        from app.models.repository import (
            Repository,
            InstallationRepository
        )

        token_data = await cls.create_installation_token(
            installation_id
        )

        token = token_data["token"]

        headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28"
        }

        installation = db.scalar(
            select(GitHubInstallation).where(
                GitHubInstallation.installation_id == installation_id
            )
        )

        if not installation:
            raise ValueError("GitHub installation not found.")

        repositories = []
        page = 1

        async with httpx.AsyncClient(timeout=30.0) as client:

            while True:

                response = await client.get(
                    f"{GITHUB_API}/installation/repositories",
                    headers=headers,
                    params={
                        "per_page": 100,
                        "page": page
                    }
                )

                response.raise_for_status()

                batch = response.json().get(
                    "repositories", []
                )

                if not batch:
                    break

                for item in batch:

                    repo = db.scalar(
                        select(Repository).where(
                            Repository.github_repo_id == item["id"]
                        )
                    )

                    if repo is None:
                        repo = Repository(
                            github_repo_id=item["id"],
                            name=item["name"],
                            full_name=item["full_name"],
                            html_url=item["html_url"],
                            default_branch=item["default_branch"],
                            private=item["private"]
                        )
                        db.add(repo)

                    else:
                        repo.name = item["name"]
                        repo.full_name = item["full_name"]
                        repo.html_url = item["html_url"]
                        repo.default_branch = item["default_branch"]
                        repo.private = item["private"]

                    repo.description = item.get("description")
                    repo.language = item.get("language")

                    db.flush()

                    association = db.get(
                        InstallationRepository,
                        (installation.id, repo.id)
                    )

                    if association is None:
                        db.add(
                            InstallationRepository(
                                installation_id=installation.id,
                                repository_id=repo.id
                            )
                        )

                    repositories.append({
                        "id": repo.id,
                        "github_repo_id": repo.github_repo_id,
                        "name": repo.name,
                        "full_name": repo.full_name,
                        "private": repo.private,
                        "default_branch": repo.default_branch
                    })

                page += 1

        db.commit()

        return repositories

