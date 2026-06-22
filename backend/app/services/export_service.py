import io
import pandas as pd
from typing import Dict, Any
from fastapi.responses import StreamingResponse
from app.services.session_service import SessionService

class ExportService:
    @staticmethod
    def get_orders_df(session: Dict[str, Any]) -> pd.DataFrame:
        orders = session.get("orders", [])
        data = []
        for order in orders:
            data.append({
                "Name": order.get("name"),
                "Order": order.get("order_text"),
                "Notes": order.get("notes") or "",
                "Submitted At": order.get("submitted_at")
            })
        return pd.DataFrame(data)

    @classmethod
    def export_csv(cls, session_id: str) -> StreamingResponse:
        session = SessionService.get_session(session_id)
        df = cls.get_orders_df(session)
        
        stream = io.StringIO()
        df.to_csv(stream, index=False)
        response = StreamingResponse(
            iter([stream.getvalue()]),
            media_type="text/csv"
        )
        # Safe restaurant name for headers
        safe_name = "".join([c if c.isalnum() else "_" for c in session.get("restaurant_name", "orders")])
        response.headers["Content-Disposition"] = f"attachment; filename=orders_{safe_name}.csv"
        return response

    @classmethod
    def export_excel(cls, session_id: str) -> StreamingResponse:
        session = SessionService.get_session(session_id)
        df = cls.get_orders_df(session)
        
        # Bytes stream for Excel
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Orders')
            
        output.seek(0)
        
        response = StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        safe_name = "".join([c if c.isalnum() else "_" for c in session.get("restaurant_name", "orders")])
        response.headers["Content-Disposition"] = f"attachment; filename=orders_{safe_name}.xlsx"
        return response

    @classmethod
    def export_text(cls, session_id: str) -> StreamingResponse:
        session = SessionService.get_session(session_id)
        orders = session.get("orders", [])
        
        text_content = []
        for order in orders:
            line = f"{order.get('name')}\n{order.get('order_text')}"
            if order.get("notes"):
                line += f"\n{order.get('notes')}"
            text_content.append(line)
            
        final_text = "\n\n".join(text_content)
        
        stream = io.StringIO(final_text)
        response = StreamingResponse(
            iter([stream.getvalue()]),
            media_type="text/plain"
        )
        safe_name = "".join([c if c.isalnum() else "_" for c in session.get("restaurant_name", "orders")])
        response.headers["Content-Disposition"] = f"attachment; filename=orders_{safe_name}.txt"
        return response
