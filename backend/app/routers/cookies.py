from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/cookies", tags=["cookies"])


@router.get("")
def list_cookies(db: Session = Depends(get_db)):
    return db.query(models.Cookie).order_by(models.Cookie.domain).all()


@router.post("")
def upsert_cookie(payload: schemas.CookieIn, db: Session = Depends(get_db)):
    existing = (
        db.query(models.Cookie)
        .filter_by(domain=payload.domain, name=payload.name, path=payload.path)
        .first()
    )
    if existing:
        existing.value = payload.value
        db.commit()
        db.refresh(existing)
        return existing
    cookie = models.Cookie(**payload.dict())
    db.add(cookie)
    db.commit()
    db.refresh(cookie)
    return cookie


@router.delete("/{cookie_id}")
def delete_cookie(cookie_id: str, db: Session = Depends(get_db)):
    cookie = db.query(models.Cookie).get(cookie_id)
    if not cookie:
        raise HTTPException(404, "Cookie not found")
    db.delete(cookie)
    db.commit()
    return {"ok": True}


@router.delete("")
def clear_cookies(domain: str = None, db: Session = Depends(get_db)):
    q = db.query(models.Cookie)
    if domain:
        q = q.filter_by(domain=domain)
    q.delete()
    db.commit()
    return {"ok": True}
