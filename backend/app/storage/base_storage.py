from abc import ABC, abstractmethod
from typing import List, Optional, Dict, Any

class BaseStorage(ABC):
    @abstractmethod
    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve a session by its ID."""
        pass

    @abstractmethod
    def get_all_sessions(self) -> List[Dict[str, Any]]:
        """Retrieve all sessions."""
        pass

    @abstractmethod
    def save_session(self, session_data: Dict[str, Any]) -> Dict[str, Any]:
        """Save (create or update) a session."""
        pass

    @abstractmethod
    def delete_session(self, session_id: str) -> bool:
        """Delete a session by its ID."""
        pass
