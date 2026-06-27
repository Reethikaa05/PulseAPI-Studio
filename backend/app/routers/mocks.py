from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session
from typing import List
import re
import json
from .. import models, schemas
from ..database import get_db

router = APIRouter(tags=["mocks"])


@router.get("/api/mocks", response_model=List[schemas.MockServerOut])
def list_mocks(db: Session = Depends(get_db)):
    return db.query(models.MockServer).order_by(models.MockServer.created_at).all()


@router.post("/api/mocks", response_model=schemas.MockServerOut)
def create_mock(payload: schemas.MockServerCreate, db: Session = Depends(get_db)):
    # Verify collection exists
    col = db.query(models.Collection).get(payload.collection_id)
    if not col:
        raise HTTPException(400, "Collection not found")
    mock = models.MockServer(
        name=payload.name,
        collection_id=payload.collection_id,
        description=payload.description or ""
    )
    db.add(mock)
    db.commit()
    db.refresh(mock)
    return mock


@router.delete("/api/mocks/{mock_id}")
def delete_mock(mock_id: str, db: Session = Depends(get_db)):
    mock = db.query(models.MockServer).get(mock_id)
    if not mock:
        raise HTTPException(404, "Mock server not found")
    db.delete(mock)
    db.commit()
    return {"ok": True}


def extract_path(url: str) -> str:
    # Remove protocol
    url_clean = re.sub(r'^https?://', '', url)
    # Remove {{var}} prefix if exists at start
    url_clean = re.sub(r'^\{\{[^}]+\}\}/?', '', url_clean)
    
    if '/' in url_clean:
        # If the first segment looks like a domain name, drop it
        parts = url_clean.split('/', 1)
        if '.' in parts[0] and '{' not in parts[0]:
            p = parts[1]
        else:
            p = url_clean
    else:
        # If it's a domain-only string, path is empty
        if '.' in url_clean and '{' not in url_clean:
            p = ""
        else:
            p = url_clean
            
    p = p.split('?')[0].strip('/')
    return p


def match_path(saved_url: str, incoming_path: str) -> bool:
    saved_path = extract_path(saved_url)
    placeholder = "___VAR___"
    temp = re.sub(r'\{\{[^}]+\}\}', placeholder, saved_path)
    escaped = re.escape(temp)
    pattern = "^" + escaped.replace(placeholder, "([^/]+)") + "$"
    return bool(re.match(pattern, incoming_path))


@router.api_route("/mock/{mock_id}/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"])
async def handle_mock_request(mock_id: str, path: str, request: Request, db: Session = Depends(get_db)):
    mock = db.query(models.MockServer).get(mock_id)
    if not mock:
        return Response(status_code=404, content=json.dumps({"error": "Mock server not found"}), media_type="application/json")
        
    collection = db.query(models.Collection).get(mock.collection_id)
    if not collection:
        return Response(status_code=404, content=json.dumps({"error": "Mock collection not found"}), media_type="application/json")
        
    # Match request method and path
    incoming_method = request.method.upper()
    incoming_path = path.strip('/')
    
    matched_req = None
    for r in collection.requests:
        if r.method.upper() == incoming_method and match_path(r.url, incoming_path):
            matched_req = r
            break
            
    if not matched_req:
        return Response(
            status_code=404,
            content=json.dumps({
                "error": f"No mock request found matching {incoming_method} /{incoming_path}",
                "mock_server_id": mock_id,
                "collection": collection.name
            }),
            media_type="application/json"
        )
        
    # Build headers
    headers = {}
    content_type_set = False
    
    # Parse mock_response_headers from DB (it is JSON stored as list of Dict)
    mock_headers = matched_req.mock_response_headers or []
    for h in mock_headers:
        if h.get("enabled", True) and h.get("key"):
            key = h.get("key")
            value = h.get("value", "")
            headers[key] = value
            if key.lower() == "content-type":
                content_type_set = True
                
    if not content_type_set:
        headers["Content-Type"] = "application/json"
        
    # Return mock response
    return Response(
        status_code=matched_req.mock_response_code or 200,
        content=matched_req.mock_response_body or "",
        headers=headers
    )
