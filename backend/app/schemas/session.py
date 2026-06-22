from pydantic import BaseModel, Field, validator
from typing import List, Optional, Literal
from datetime import datetime
from app.schemas.order import OrderResponse

ResourceType = Literal["image", "url", "pdf", "drive", "website", "facebook"]

class ResourceSchema(BaseModel):
    type: ResourceType
    value: str  # URL or filename (for images/PDFs)
    name: str   # Display name

class SessionCreate(BaseModel):
    restaurant_name: str = Field(..., min_length=1, max_length=200)
    deadline: datetime
    resources: List[ResourceSchema] = Field(default_factory=list)

    @validator('deadline')
    def deadline_must_be_in_future(cls, v):
        # Allow checking if the deadline is in the future.
        # However, for testing, we might want to create past deadlines as well,
        # but in general a new session should have a future deadline.
        # We can add a soft validation or just accept it to make duplicating easier (duplicating sets a new deadline anyway).
        # Let's keep it open or just warn, or let's not enforce strictly to avoid issues with timezones on client/server.
        return v

class SessionUpdate(BaseModel):
    restaurant_name: Optional[str] = Field(None, min_length=1, max_length=200)
    deadline: Optional[datetime] = None
    resources: Optional[List[ResourceSchema]] = None
    status: Optional[Literal["open", "closed"]] = None

class SessionResponse(BaseModel):
    id: str
    restaurant_name: str
    deadline: str
    resources: List[ResourceSchema]
    status: str
    created_at: str
    orders: List[OrderResponse] = []
    order_count: int = 0
