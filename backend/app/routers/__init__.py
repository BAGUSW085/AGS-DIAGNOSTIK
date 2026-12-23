"""
API routers package (3 Pilar Inti AGOS Smart Diagnostik).
"""

from app.routers.auth import router as auth_router
from app.routers.vehicles import router as vehicles_router
from app.routers.diagnostics import router as diagnostics_router
from app.routers.manuals import router as manuals_router

__all__ = [
    "auth_router",
    "vehicles_router",
    "diagnostics_router",
    "manuals_router",
]
