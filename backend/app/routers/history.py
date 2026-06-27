from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models
from ..database import get_db

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("")
def list_history(db: Session = Depends(get_db), limit: int = 100):
    items = (
        db.query(models.HistoryEntry)
        .order_by(models.HistoryEntry.created_at.desc())
        .limit(limit)
        .all()
    )
    return items


@router.delete("/{entry_id}")
def delete_history_entry(entry_id: str, db: Session = Depends(get_db)):
    item = db.query(models.HistoryEntry).get(entry_id)
    if not item:
        raise HTTPException(404, "History entry not found")
    db.delete(item)
    db.commit()
    return {"ok": True}


@router.delete("")
def clear_history(db: Session = Depends(get_db)):
    db.query(models.HistoryEntry).delete()
    db.commit()
    return {"ok": True}
