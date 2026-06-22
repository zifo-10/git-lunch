from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class OrderCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    order_text: str = Field(..., min_length=1, max_length=500)
    notes: Optional[str] = Field(None, max_length=500)

class OrderUpdate(BaseModel):
    order_text: str = Field(..., min_length=1, max_length=500)
    notes: Optional[str] = Field(None, max_length=500)

class OrderResponse(BaseModel):
    name: str
    order_text: str
    notes: Optional[str] = None
    submitted_at: str
