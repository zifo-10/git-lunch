from fastapi import APIRouter, Depends
from app.services.export_service import ExportService
from app.services.auth_service import get_current_moderator, TokenData

router = APIRouter(tags=["Exports"])

@router.get("/export/csv/{session_id}")
async def export_csv(
    session_id: str,
    moderator: TokenData = Depends(get_current_moderator)
):
    return ExportService.export_csv(session_id)

@router.get("/export/excel/{session_id}")
async def export_excel(
    session_id: str,
    moderator: TokenData = Depends(get_current_moderator)
):
    return ExportService.export_excel(session_id)

@router.get("/export/text/{session_id}")
async def export_text(
    session_id: str,
    moderator: TokenData = Depends(get_current_moderator)
):
    return ExportService.export_text(session_id)
