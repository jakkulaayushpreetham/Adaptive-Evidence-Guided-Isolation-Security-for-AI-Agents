from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import OLLAMA_WARMUP
from backend.database.database import init_database
from backend.api.task_routes import router as task_router
from backend.api.agent_routes import router as agent_router
from backend.api.capability_routes import router as capability_router
from backend.api.security_routes import router as security_router
from backend.api.trust_routes import router as trust_router
from backend.api.dynamic_routes import router as dynamic_router
from backend.api.websocket import router as ws_router
from backend.api.report_routes import router as report_router
from backend.api.github_routes import router as github_router
from backend.api_security import api_security_router
from backend.api.analytics_routes import router as analytics_router
from backend.api.atlas_x_routes import atlas_x_router
from backend.api.drive_routes import router as drive_router
from backend.api.nexus_routes import router as nexus_router
from backend.services.task_analyzer_service import TaskAnalyzerService


from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_database()
    if OLLAMA_WARMUP:
        # Pay model-load cost once during startup instead of on the first click.
        TaskAnalyzerService().warm_up_ollama()
    yield

# Ensure database tables exist immediately on startup
init_database()

app = FastAPI(
    title="AEGIS-AI Security Controller",
    version="0.6.0",
    lifespan=lifespan,
)

# Allow React SOC frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "AEGIS-AI",
    }


app.include_router(task_router)
app.include_router(agent_router)
app.include_router(capability_router)
app.include_router(security_router)
app.include_router(trust_router)
app.include_router(dynamic_router)
app.include_router(ws_router)
app.include_router(report_router)
app.include_router(github_router)
app.include_router(api_security_router)
app.include_router(analytics_router)
app.include_router(atlas_x_router, prefix="/api/atlas-x", tags=["atlas-x"])
app.include_router(drive_router)
app.include_router(nexus_router)


@app.get("/auth/google/callback")
async def root_google_oauth_callback(
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
):
    """Fallback redirect endpoint matching Google Cloud Console default redirect URI."""
    from backend.api.drive_routes import handle_oauth_callback_get
    return await handle_oauth_callback_get(code=code, state=state, error=error)

