from fastapi import APIRouter

from app.api.v1 import admin, auth, biodata, interests, messaging, privacy

api_router = APIRouter()
api_router.include_router(admin.router)
api_router.include_router(auth.router)
api_router.include_router(biodata.router)
api_router.include_router(interests.router)
api_router.include_router(messaging.router)
api_router.include_router(privacy.router)
