from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
from app.schemas.session import SessionCreate, SessionUpdate, SessionResponse
from app.schemas.order import OrderCreate, OrderUpdate, OrderResponse
from app.services.session_service import SessionService
from app.services.auth_service import get_current_moderator, TokenData

router = APIRouter(tags=["Sessions"])

class ReopenRequest(BaseModel):
    deadline: datetime

# --- Moderator Routes ---

@router.get("/sessions", response_model=List[SessionResponse])
async def get_sessions(
    search: Optional[str] = None,
    moderator: TokenData = Depends(get_current_moderator)
):
    sessions = SessionService.get_all_sessions(search=search)
    return [
        {**s, "order_count": len(s.get("orders", []))} for s in sessions
    ]

@router.post("/sessions", response_model=SessionResponse, status_code=status.HTTP_201_CREATED)
async def create_session(
    session_data: SessionCreate,
    moderator: TokenData = Depends(get_current_moderator)
):
    session = SessionService.create_session(session_data)
    return {**session, "order_count": 0}

@router.get("/sessions/{session_id}", response_model=SessionResponse)
async def get_session_details(
    session_id: str,
    moderator: TokenData = Depends(get_current_moderator)
):
    session = SessionService.get_session(session_id)
    return {**session, "order_count": len(session.get("orders", []))}

@router.put("/sessions/{session_id}", response_model=SessionResponse)
async def update_session(
    session_id: str,
    session_data: SessionUpdate,
    moderator: TokenData = Depends(get_current_moderator)
):
    session = SessionService.update_session(session_id, session_data)
    return {**session, "order_count": len(session.get("orders", []))}

@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_session(
    session_id: str,
    moderator: TokenData = Depends(get_current_moderator)
):
    SessionService.delete_session(session_id)

@router.post("/sessions/{session_id}/duplicate", response_model=SessionResponse)
async def duplicate_session(
    session_id: str,
    moderator: TokenData = Depends(get_current_moderator)
):
    session = SessionService.duplicate_session(session_id)
    return {**session, "order_count": 0}

@router.post("/sessions/{session_id}/close", response_model=SessionResponse)
async def close_session(
    session_id: str,
    moderator: TokenData = Depends(get_current_moderator)
):
    session = SessionService.close_session(session_id)
    return {**session, "order_count": len(session.get("orders", []))}

@router.post("/sessions/{session_id}/reopen", response_model=SessionResponse)
async def reopen_session(
    session_id: str,
    reopen_data: ReopenRequest,
    moderator: TokenData = Depends(get_current_moderator)
):
    session = SessionService.reopen_session(session_id, reopen_data.deadline)
    return {**session, "order_count": len(session.get("orders", []))}


# --- Public / Visitor Routes ---

@router.get("/public/{session_id}", response_model=SessionResponse)
async def get_public_session(session_id: str):
    # Retrieve session for public display. Wait, let's auto-calculate status before serving.
    session = SessionService.get_session(session_id)
    return {**session, "order_count": len(session.get("orders", []))}

@router.post("/sessions/{session_id}/orders", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def submit_order(
    session_id: str,
    order_data: OrderCreate
):
    return SessionService.add_order(session_id, order_data)

@router.put("/sessions/{session_id}/orders/{name}", response_model=OrderResponse)
async def update_order(
    session_id: str,
    name: str,
    order_data: OrderUpdate
):
    return SessionService.update_order(session_id, name, order_data)
