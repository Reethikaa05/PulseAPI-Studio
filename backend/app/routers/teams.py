from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/teams", tags=["teams"])


@router.get("", response_model=List[schemas.TeamOut])
def list_teams(db: Session = Depends(get_db)):
    return db.query(models.Team).order_by(models.Team.created_at).all()


@router.post("", response_model=schemas.TeamOut)
def create_team(payload: schemas.TeamCreate, db: Session = Depends(get_db)):
    team = models.Team(name=payload.name, description=payload.description or "")
    db.add(team)
    db.flush()
    # Add a default admin member for demo purposes
    db.add(models.TeamMember(team_id=team.id, email="owner@example.com", role="admin"))
    db.commit()
    db.refresh(team)
    return team


@router.delete("/{team_id}")
def delete_team(team_id: str, db: Session = Depends(get_db)):
    team = db.query(models.Team).get(team_id)
    if not team:
        raise HTTPException(404, "Team not found")
    # Orphan collections: set team_id to None
    cols = db.query(models.Collection).filter(models.Collection.team_id == team_id).all()
    for col in cols:
        col.team_id = None
    db.delete(team)
    db.commit()
    return {"ok": True}


@router.get("/{team_id}/members", response_model=List[schemas.TeamMemberOut])
def list_members(team_id: str, db: Session = Depends(get_db)):
    team = db.query(models.Team).get(team_id)
    if not team:
        raise HTTPException(404, "Team not found")
    return team.members


@router.post("/{team_id}/members", response_model=schemas.TeamMemberOut)
def add_member(team_id: str, payload: schemas.TeamMemberCreate, db: Session = Depends(get_db)):
    team = db.query(models.Team).get(team_id)
    if not team:
        raise HTTPException(404, "Team not found")
    member = models.TeamMember(
        team_id=team_id,
        email=payload.email,
        role=payload.role or "member"
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return member


@router.delete("/{team_id}/members/{member_id}")
def remove_member(team_id: str, member_id: str, db: Session = Depends(get_db)):
    member = db.query(models.TeamMember).filter(
        models.TeamMember.id == member_id,
        models.TeamMember.team_id == team_id
    ).first()
    if not member:
        raise HTTPException(404, "Member not found")
    db.delete(member)
    db.commit()
    return {"ok": True}
