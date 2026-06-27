from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/collections", tags=["collections"])


from typing import Optional

@router.get("")
def list_collections(team_id: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.Collection)
    if team_id == "personal":
        query = query.filter(models.Collection.team_id == None)
    elif team_id:
        query = query.filter(models.Collection.team_id == team_id)
    cols = query.order_by(models.Collection.created_at).all()
    result = []
    for c in cols:
        result.append({
            "id": c.id,
            "name": c.name,
            "description": c.description,
            "team_id": c.team_id,
            "created_at": c.created_at,
            "requests": [
                {
                    "id": r.id,
                    "collection_id": r.collection_id,
                    "name": r.name,
                    "method": r.method,
                    "url": r.url,
                    "params": r.params,
                    "headers": r.headers,
                    "body_mode": r.body_mode,
                    "body_raw": r.body_raw,
                    "body_raw_type": r.body_raw_type,
                    "body_form": r.body_form,
                    "auth_type": r.auth_type,
                    "auth_data": r.auth_data,
                    "pre_request_script": r.pre_request_script,
                    "test_script": r.test_script,
                    "mock_response_code": r.mock_response_code,
                    "mock_response_body": r.mock_response_body,
                    "mock_response_headers": r.mock_response_headers,
                    "created_at": r.created_at,
                    "updated_at": r.updated_at,
                }
                for r in c.requests
            ],
        })
    return result


@router.post("")
def create_collection(payload: schemas.CollectionCreate, db: Session = Depends(get_db)):
    col = models.Collection(
        name=payload.name,
        description=payload.description or "",
        team_id=payload.team_id
    )
    db.add(col)
    db.commit()
    db.refresh(col)
    return col


@router.put("/{collection_id}")
def rename_collection(collection_id: str, payload: schemas.CollectionCreate, db: Session = Depends(get_db)):
    col = db.query(models.Collection).get(collection_id)
    if not col:
        raise HTTPException(404, "Collection not found")
    col.name = payload.name
    col.description = payload.description or ""
    db.commit()
    db.refresh(col)
    return col


@router.delete("/{collection_id}")
def delete_collection(collection_id: str, db: Session = Depends(get_db)):
    col = db.query(models.Collection).get(collection_id)
    if not col:
        raise HTTPException(404, "Collection not found")
    db.delete(col)
    db.commit()
    return {"ok": True}


@router.post("/{collection_id}/requests")
def create_request(collection_id: str, payload: schemas.RequestPayload, db: Session = Depends(get_db)):
    col = db.query(models.Collection).get(collection_id)
    if not col:
        raise HTTPException(404, "Collection not found")
    req = models.SavedRequest(
        collection_id=collection_id,
        name=payload.name,
        method=payload.method,
        url=payload.url,
        params=[p.dict() for p in payload.params],
        headers=[h.dict() for h in payload.headers],
        body_mode=payload.body_mode,
        body_raw=payload.body_raw,
        body_raw_type=payload.body_raw_type,
        body_form=[b.dict() for b in payload.body_form],
        auth_type=payload.auth_type,
        auth_data=payload.auth_data,
        pre_request_script=payload.pre_request_script,
        test_script=payload.test_script,
        mock_response_code=payload.mock_response_code,
        mock_response_body=payload.mock_response_body,
        mock_response_headers=[h.dict() for h in payload.mock_response_headers],
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@router.put("/requests/{request_id}")
def update_request(request_id: str, payload: schemas.RequestPayload, db: Session = Depends(get_db)):
    req = db.query(models.SavedRequest).get(request_id)
    if not req:
        raise HTTPException(404, "Request not found")
    req.name = payload.name
    req.method = payload.method
    req.url = payload.url
    req.params = [p.dict() for p in payload.params]
    req.headers = [h.dict() for h in payload.headers]
    req.body_mode = payload.body_mode
    req.body_raw = payload.body_raw
    req.body_raw_type = payload.body_raw_type
    req.body_form = [b.dict() for b in payload.body_form]
    req.auth_type = payload.auth_type
    req.auth_data = payload.auth_data
    req.pre_request_script = payload.pre_request_script
    req.test_script = payload.test_script
    req.mock_response_code = payload.mock_response_code
    req.mock_response_body = payload.mock_response_body
    req.mock_response_headers = [h.dict() for h in payload.mock_response_headers]
    db.commit()
    db.refresh(req)
    return req


@router.delete("/requests/{request_id}")
def delete_request(request_id: str, db: Session = Depends(get_db)):
    req = db.query(models.SavedRequest).get(request_id)
    if not req:
        raise HTTPException(404, "Request not found")
    db.delete(req)
    db.commit()
    return {"ok": True}


def _kv_to_postman(rows, disabled_key="disabled"):
    return [
        {"key": r.get("key", ""), "value": r.get("value", ""), disabled_key: not r.get("enabled", True)}
        for r in (rows or [])
        if r.get("key")
    ]


@router.get("/{collection_id}/export")
def export_collection(collection_id: str, db: Session = Depends(get_db)):
    """Export a collection as Postman Collection v2.1 JSON."""
    col = db.query(models.Collection).get(collection_id)
    if not col:
        raise HTTPException(404, "Collection not found")

    items = []
    for r in col.requests:
        header = _kv_to_postman(r.headers)
        query = _kv_to_postman(r.params)
        body = None
        if r.body_mode == "raw":
            body = {"mode": "raw", "raw": r.body_raw,
                    "options": {"raw": {"language": "json" if r.body_raw_type == "json" else "text"}}}
        elif r.body_mode in ("form-data", "x-www-form-urlencoded"):
            mode_key = "formdata" if r.body_mode == "form-data" else "urlencoded"
            body = {"mode": mode_key, mode_key: _kv_to_postman(r.body_form)}

        auth = None
        if r.auth_type == "bearer":
            auth = {"type": "bearer", "bearer": [{"key": "token", "value": (r.auth_data or {}).get("token", ""), "type": "string"}]}
        elif r.auth_type == "basic":
            auth = {"type": "basic", "basic": [
                {"key": "username", "value": (r.auth_data or {}).get("username", ""), "type": "string"},
                {"key": "password", "value": (r.auth_data or {}).get("password", ""), "type": "string"},
            ]}

        items.append({
            "name": r.name,
            "request": {
                "method": r.method,
                "header": header,
                "url": {"raw": r.url, "query": query},
                **({"body": body} if body else {}),
                **({"auth": auth} if auth else {}),
            },
            "event": [
                e for e in [
                    {"listen": "prerequest", "script": {"type": "text/javascript", "exec": (r.pre_request_script or "").split("\n")}} if r.pre_request_script else None,
                    {"listen": "test", "script": {"type": "text/javascript", "exec": (r.test_script or "").split("\n")}} if r.test_script else None,
                ] if e
            ],
        })

    return {
        "info": {
            "name": col.name,
            "description": col.description,
            "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
        },
        "item": items,
    }


@router.post("/import")
def import_collection(payload: schemas.CollectionImport, db: Session = Depends(get_db)):
    """Import a Postman Collection v2 / v2.1 JSON export."""
    pj = payload.postman_json
    info = pj.get("info", {})
    col = models.Collection(name=info.get("name", "Imported Collection"), description=info.get("description", ""))
    db.add(col)
    db.flush()

    def parse_kv(arr):
        return [
            {"key": i.get("key", ""), "value": i.get("value", ""), "enabled": not i.get("disabled", False)}
            for i in (arr or [])
        ]

    for item in pj.get("item", []):
        req = item.get("request", {})
        url_obj = req.get("url", {})
        url = url_obj.get("raw", "") if isinstance(url_obj, dict) else str(url_obj)
        query = url_obj.get("query", []) if isinstance(url_obj, dict) else []
        body_obj = req.get("body") or {}
        body_mode_map = {"raw": "raw", "formdata": "form-data", "urlencoded": "x-www-form-urlencoded"}
        body_mode = body_mode_map.get(body_obj.get("mode"), "none")
        body_raw = body_obj.get("raw", "") if body_mode == "raw" else ""
        body_form = parse_kv(body_obj.get("formdata") or body_obj.get("urlencoded")) if body_mode != "raw" else []

        auth_obj = req.get("auth") or {}
        auth_type = "none"
        auth_data = {}
        if auth_obj.get("type") == "bearer":
            tok = next((x.get("value") for x in auth_obj.get("bearer", []) if x.get("key") == "token"), "")
            auth_type, auth_data = "bearer", {"token": tok}
        elif auth_obj.get("type") == "basic":
            fields = {x.get("key"): x.get("value") for x in auth_obj.get("basic", [])}
            auth_type, auth_data = "basic", {"username": fields.get("username", ""), "password": fields.get("password", "")}

        pre_script, test_script = "", ""
        for ev in item.get("event", []):
            exec_lines = "\n".join(ev.get("script", {}).get("exec", []))
            if ev.get("listen") == "prerequest":
                pre_script = exec_lines
            elif ev.get("listen") == "test":
                test_script = exec_lines

        db.add(models.SavedRequest(
            collection_id=col.id,
            name=item.get("name", "Imported Request"),
            method=req.get("method", "GET"),
            url=url,
            params=parse_kv(query),
            headers=parse_kv(req.get("header")),
            body_mode=body_mode,
            body_raw=body_raw,
            body_raw_type="json",
            body_form=body_form,
            auth_type=auth_type,
            auth_data=auth_data,
            pre_request_script=pre_script,
            test_script=test_script,
        ))

    db.commit()
    db.refresh(col)
    return {"ok": True, "collection_id": col.id, "imported": len(pj.get("item", []))}
