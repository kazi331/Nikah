from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.config import settings

from fastapi import FastAPI
from scalar_fastapi import add_scalar_reference
from scalar_fastapi import add_scalar_reference, Theme

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

add_scalar_reference(app)
add_scalar_reference(app, route="/docs/scalar", theme=Theme.KEPLER)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "service": "nikah-api"}

@app.get("/", )
def root():
    return { "message": "Welcome to Nikah API. Visit /docs for API documentation." }

app.include_router(api_router, prefix=settings.API_V1_PREFIX)
