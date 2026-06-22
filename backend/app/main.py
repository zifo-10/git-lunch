import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from app.config import settings
from app.routers import auth, sessions, upload, export

app = FastAPI(
    title="Fooder API",
    description="Backend API for Fooder Team Food Ordering Web Application",
    version="1.0.0",
)

# Configure CORS
origins = [origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins + ["*"],  # Fallback for development, settings control production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    # Log exception (could use standard python logging, but print works for docker output)
    print(f"Unhandled Exception: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected error occurred. Please check logs."}
    )

# Ensure upload directory exists before mounting
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.STORAGE_DIR, exist_ok=True)

# Mount Static Files (for uploaded menus/images)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(auth.router)
app.include_router(sessions.router)
app.include_router(upload.router)
app.include_router(export.router)

@app.get("/health")
async def health_check():
    return {"status": "healthy", "storage": settings.STORAGE_DIR, "uploads": settings.UPLOAD_DIR}
