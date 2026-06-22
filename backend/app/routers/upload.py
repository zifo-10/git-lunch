import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from app.config import settings
from app.services.auth_service import get_current_moderator, TokenData

router = APIRouter(tags=["Uploads"])

ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".pdf"}

@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    moderator: TokenData = Depends(get_current_moderator)
):
    # Validate extension
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )
        
    # Generate a unique secure name
    unique_filename = f"{uuid.uuid4().hex}{file_ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    # Save the file
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save file: {str(e)}"
        )
        
    return {
        "filename": file.filename,
        "saved_name": unique_filename,
        "url": f"/uploads/{unique_filename}"
    }
