from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/environments", tags=["environments"])


def serialize(env: models.Environment):
    return {
        "id": env.id,
        "name": env.name,
        "created_at": env.created_at,
        "variables": [
            {"id": v.id, "key": v.key, "value": v.value, "enabled": bool(v.enabled)}
            for v in env.variables
        ],
    }


@router.get("")
def list_environments(db: Session = Depends(get_db)):
    envs = db.query(models.Environment).order_by(models.Environment.created_at).all()
    return [serialize(e) for e in envs]


@router.post("")
def create_environment(payload: schemas.EnvironmentCreate, db: Session = Depends(get_db)):
    env = models.Environment(name=payload.name)
    db.add(env)
    db.flush()
    for v in payload.variables:
        db.add(models.EnvironmentVariable(
            environment_id=env.id, key=v.key, value=v.value, enabled=int(v.enabled)
        ))
    db.commit()
    db.refresh(env)
    return serialize(env)


@router.put("/{env_id}")
def update_environment(env_id: str, payload: schemas.EnvironmentCreate, db: Session = Depends(get_db)):
    env = db.query(models.Environment).get(env_id)
    if not env:
        raise HTTPException(404, "Environment not found")
    env.name = payload.name
    db.query(models.EnvironmentVariable).filter_by(environment_id=env_id).delete()
    db.flush()
    for v in payload.variables:
        db.add(models.EnvironmentVariable(
            environment_id=env_id, key=v.key, value=v.value, enabled=int(v.enabled)
        ))
    db.commit()
    db.refresh(env)
    return serialize(env)


@router.delete("/{env_id}")
def delete_environment(env_id: str, db: Session = Depends(get_db)):
    env = db.query(models.Environment).get(env_id)
    if not env:
        raise HTTPException(404, "Environment not found")
    db.delete(env)
    db.commit()
    return {"ok": True}
