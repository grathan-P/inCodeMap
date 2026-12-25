
from fastapi import FastAPI

from app.core.config import settings
from app.api.routes import health
from app.api.routes import github

from app.api.routes import repositories

app = FastAPI(
    title=settings.APP_NAME,
    description="Map your code. Understand your software.",
    version="0.1.0"
)

app.include_router(health.router)
app.include_router(
    github.router,
    prefix="/api/v1"
)
app.include_router(
    repositories.router,
    prefix="/api/v1"
)


@app.get("/")
async def root():
    return {
        "project": "inCodeMap",
        "message": "Welcome to inCodeMap API",
        "status": "running"
    }
