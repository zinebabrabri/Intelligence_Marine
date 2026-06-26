import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import analytics, dataset, health, prediction, reports
from app.core.config import settings
from app.core.exceptions import EcoRiskError
from app.core.logger import logger
from app.model import model_manager
from app.repositories.dataset_repository import DatasetRepository


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    model_manager.load()
    if model_manager.is_loaded:
        logger.info("Model loaded successfully at startup")
    else:
        logger.warning(f"Model failed to load at startup: {model_manager.load_error}")
    try:
        DatasetRepository().load()
        logger.info("Dataset loaded successfully at startup")
    except Exception as e:
        logger.warning(f"Dataset failed to load at startup: {e}")
    yield
    logger.info(f"Shutting down {settings.app_name}")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="API de prédiction et d'analyse des risques environnementaux. "
    "Utilise un modèle Random Forest pour évaluer le risque écologique "
    "à partir de données environnementales.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    contact={
        "name": "ECO RISK AI Team",
    },
    license_info={
        "name": "MIT",
    },
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    elapsed = time.time() - start
    logger.info("Request processed", extra={
        "method": request.method,
        "path": request.url.path,
        "status": response.status_code,
        "elapsed_ms": round(elapsed * 1000, 2),
    })
    return response


@app.exception_handler(EcoRiskError)
async def ecorisk_error_handler(request: Request, exc: EcoRiskError):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": exc.code,
                "message": exc.message,
            },
        },
    )


@app.exception_handler(Exception)
async def global_error_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception", extra={
        "path": request.url.path,
        "method": request.method,
        "error": str(exc),
    })
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": {
                "code": "INTERNAL_ERROR",
                "message": "Une erreur interne est survenue.",
            },
        },
    )


app.include_router(health.router, prefix=settings.api_prefix)
app.include_router(prediction.router, prefix=settings.api_prefix)
app.include_router(analytics.router, prefix=settings.api_prefix)
app.include_router(dataset.router, prefix=settings.api_prefix)
app.include_router(reports.router, prefix=settings.api_prefix)
