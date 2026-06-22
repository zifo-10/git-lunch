import os
import json
import tempfile
import threading
from typing import List, Optional, Dict, Any
from app.config import settings
from app.storage.base_storage import BaseStorage

class JSONStorage(BaseStorage):
    def __init__(self):
        self.file_path = os.path.join(settings.STORAGE_DIR, "sessions.json")
        self.lock = threading.Lock()
        self._ensure_file_exists()

    def _ensure_file_exists(self):
        if not os.path.exists(self.file_path):
            with self.lock:
                # Re-check inside lock
                if not os.path.exists(self.file_path):
                    with open(self.file_path, "w", encoding="utf-8") as f:
                        json.dump([], f, indent=4)

    def _read_data(self) -> List[Dict[str, Any]]:
        with self.lock:
            try:
                with open(self.file_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except (json.JSONDecodeError, FileNotFoundError):
                return []

    def _write_data(self, data: List[Dict[str, Any]]):
        with self.lock:
            # Atomic write using a temp file
            dir_name = os.path.dirname(self.file_path)
            with tempfile.NamedTemporaryFile("w", dir=dir_name, delete=False, encoding="utf-8") as temp_file:
                json.dump(data, temp_file, indent=4, ensure_ascii=False)
                temp_file_path = temp_file.name
            
            # Atomic rename (on POSIX systems)
            os.replace(temp_file_path, self.file_path)

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        data = self._read_data()
        for session in data:
            if session.get("id") == session_id:
                return session
        return None

    def get_all_sessions(self) -> List[Dict[str, Any]]:
        return self._read_data()

    def save_session(self, session_data: Dict[str, Any]) -> Dict[str, Any]:
        data = self._read_data()
        session_id = session_data.get("id")
        
        found_idx = -1
        for idx, session in enumerate(data):
            if session.get("id") == session_id:
                found_idx = idx
                break
        
        if found_idx != -1:
            data[found_idx] = session_data
        else:
            data.append(session_data)
            
        self._write_data(data)
        return session_data

    def delete_session(self, session_id: str) -> bool:
        data = self._read_data()
        new_data = [s for s in data if s.get("id") != session_id]
        
        if len(new_data) < len(data):
            self._write_data(new_data)
            return True
        return False
