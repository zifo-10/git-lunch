import uuid
from datetime import datetime, timezone
from typing import List, Optional, Dict, Any
from fastapi import HTTPException, status
from app.storage.json_storage import JSONStorage
from app.schemas.session import SessionCreate, SessionUpdate
from app.schemas.order import OrderCreate, OrderUpdate

# Instantiate storage layer
storage = JSONStorage()

class SessionService:
    @staticmethod
    def _generate_unique_id() -> str:
        # Generate a unique 7-char hex ID, checking for collisions
        sessions = storage.get_all_sessions()
        existing_ids = {s.get("id") for s in sessions}
        while True:
            new_id = uuid.uuid4().hex[:7]
            if new_id not in existing_ids:
                return new_id

    @classmethod
    def create_session(cls, schema: SessionCreate) -> Dict[str, Any]:
        session_id = cls._generate_unique_id()
        
        # Serialize datetime to ISO string
        deadline_str = schema.deadline.isoformat()
        created_at_str = datetime.now(timezone.utc).isoformat()
        
        session_data = {
            "id": session_id,
            "restaurant_name": schema.restaurant_name,
            "deadline": deadline_str,
            "resources": [r.dict() for r in schema.resources],
            "status": "open",
            "created_at": created_at_str,
            "orders": []
        }
        
        return storage.save_session(session_data)

    @staticmethod
    def get_session(session_id: str) -> Dict[str, Any]:
        session = storage.get_session(session_id)
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Session with ID {session_id} not found"
            )
        
        # Check deadline and auto-close status if open but past deadline
        # (This acts as a soft sync of state, although frontend will also check and block editing)
        deadline = datetime.fromisoformat(session["deadline"].replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        if session["status"] == "open" and now > deadline:
            session["status"] = "closed"
            storage.save_session(session)
            
        return session

    @classmethod
    def get_all_sessions(cls, search: Optional[str] = None) -> List[Dict[str, Any]]:
        sessions = storage.get_all_sessions()
        
        # Check deadlines for all sessions to sync status
        now = datetime.now(timezone.utc)
        modified = False
        for s in sessions:
            deadline = datetime.fromisoformat(s["deadline"].replace("Z", "+00:00"))
            if s["status"] == "open" and now > deadline:
                s["status"] = "closed"
                modified = True
                
        if modified:
            # We don't want to re-write inside the loop individually, we can just save all
            for s in sessions:
                storage.save_session(s)
                
        if search:
            search_lower = search.lower()
            sessions = [s for s in sessions if search_lower in s.get("restaurant_name", "").lower()]
            
        # Sort by creation time descending (newest first)
        sessions.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return sessions

    @staticmethod
    def delete_session(session_id: str) -> bool:
        # Check if exists first
        session = storage.get_session(session_id)
        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Session with ID {session_id} not found"
            )
        return storage.delete_session(session_id)

    @classmethod
    def duplicate_session(cls, session_id: str) -> Dict[str, Any]:
        source_session = cls.get_session(session_id)
        
        # Create a duplicated session with dummy deadline (needs manual configure anyway)
        # The frontend will let moderator edit restaurant/resources and set deadline.
        # We can create it as "closed" initially, or open, but let's copy fields.
        new_id = cls._generate_unique_id()
        created_at_str = datetime.now(timezone.utc).isoformat()
        
        # Duplicate copies: Restaurant name and Resources. Only a new deadline is required.
        # We can set deadline as default to +1 hour or similar, and let the moderator edit before publishing.
        duplicated_data = {
            "id": new_id,
            "restaurant_name": source_session["restaurant_name"],
            "deadline": (datetime.now(timezone.utc)).isoformat(),  # temporary, will be edited
            "resources": source_session["resources"],
            "status": "closed",  # starts closed until deadline is configured and published
            "created_at": created_at_str,
            "orders": []
        }
        
        return storage.save_session(duplicated_data)

    @classmethod
    def update_session(cls, session_id: str, schema: SessionUpdate) -> Dict[str, Any]:
        session = cls.get_session(session_id)
        
        if schema.restaurant_name is not None:
            session["restaurant_name"] = schema.restaurant_name
        if schema.deadline is not None:
            session["deadline"] = schema.deadline.isoformat()
            # If changing deadline, we evaluate status
            now = datetime.now(timezone.utc)
            if schema.deadline > now:
                session["status"] = "open"
            else:
                session["status"] = "closed"
        if schema.resources is not None:
            session["resources"] = [r.dict() for r in schema.resources]
        if schema.status is not None:
            session["status"] = schema.status
            
        return storage.save_session(session)

    @classmethod
    def close_session(cls, session_id: str) -> Dict[str, Any]:
        session = cls.get_session(session_id)
        session["status"] = "closed"
        return storage.save_session(session)

    @classmethod
    def reopen_session(cls, session_id: str, new_deadline: datetime) -> Dict[str, Any]:
        session = cls.get_session(session_id)
        now = datetime.now(timezone.utc)
        if new_deadline <= now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New deadline must be in the future to reopen the session."
            )
        session["deadline"] = new_deadline.isoformat()
        session["status"] = "open"
        return storage.save_session(session)

    @classmethod
    def add_order(cls, session_id: str, order_schema: OrderCreate) -> Dict[str, Any]:
        session = cls.get_session(session_id)
        
        # Check deadline status
        deadline = datetime.fromisoformat(session["deadline"].replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        if session["status"] == "closed" or now > deadline:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This order has already closed."
            )
            
        # Check duplicate name
        order_name = order_schema.name.strip()
        for existing_order in session.get("orders", []):
            if existing_order["name"].lower() == order_name.lower():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"An order with the name '{order_name}' already exists in this session."
                )
                
        # Create order
        new_order = {
            "name": order_name,
            "order_text": order_schema.order_text,
            "notes": order_schema.notes,
            "submitted_at": datetime.now(timezone.utc).isoformat()
        }
        
        session.setdefault("orders", []).append(new_order)
        storage.save_session(session)
        return new_order

    @classmethod
    def update_order(cls, session_id: str, name: str, order_schema: OrderUpdate) -> Dict[str, Any]:
        session = cls.get_session(session_id)
        
        # Check deadline status
        deadline = datetime.fromisoformat(session["deadline"].replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        if session["status"] == "closed" or now > deadline:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This order has already closed."
            )
            
        # Find order
        order_to_update = None
        for order in session.get("orders", []):
            if order["name"].lower() == name.lower():
                order_to_update = order
                break
                
        if not order_to_update:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order by name '{name}' not found in this session."
            )
            
        order_to_update["order_text"] = order_schema.order_text
        order_to_update["notes"] = order_schema.notes
        order_to_update["submitted_at"] = datetime.now(timezone.utc).isoformat()
        
        storage.save_session(session)
        return order_to_update
