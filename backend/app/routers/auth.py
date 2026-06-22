from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from app.config import settings
from app.schemas.auth import LoginRequest, TokenResponse
from app.services.auth_service import AuthService

router = APIRouter(tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
async def login(login_data: LoginRequest):
    if login_data.email != settings.MODERATOR_EMAIL or not AuthService.verify_password(
        login_data.password, settings.MODERATOR_PASSWORD
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = AuthService.create_access_token(data={"sub": login_data.email})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/login/token", response_model=TokenResponse, include_in_schema=False)
async def login_for_oauth2_token(form_data: OAuth2PasswordRequestForm = Depends()):
    # This endpoint allows Swagger /docs to authorize and test authenticated endpoints
    if form_data.username != settings.MODERATOR_EMAIL or not AuthService.verify_password(
        form_data.password, settings.MODERATOR_PASSWORD
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token = AuthService.create_access_token(data={"sub": form_data.username})
    return {"access_token": access_token, "token_type": "bearer"}
