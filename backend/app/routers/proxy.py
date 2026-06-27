import time
import base64
import json as jsonlib
from urllib.parse import urlparse
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import httpx
from .. import models, schemas
from ..database import get_db
from ..varutils import resolve_vars, build_var_map

router = APIRouter(prefix="/api", tags=["runner"])


def _domain_of(url: str) -> str:
    try:
        return urlparse(url).hostname or ""
    except Exception:
        return ""


def _matching_cookies(db: Session, domain: str):
    if not domain:
        return []
    rows = db.query(models.Cookie).all()
    return [c for c in rows if domain == c.domain or domain.endswith("." + c.domain)]


def _store_cookies(db: Session, domain: str, set_cookie_headers):
    for raw in set_cookie_headers:
        # raw like "name=value; Path=/; HttpOnly"
        first = raw.split(";")[0].strip()
        if "=" not in first:
            continue
        name, value = first.split("=", 1)
        existing = db.query(models.Cookie).filter_by(domain=domain, name=name, path="/").first()
        if existing:
            existing.value = value
        else:
            db.add(models.Cookie(domain=domain, name=name, value=value, path="/"))
    db.commit()


@router.post("/send")
def send_request(payload: schemas.SendRequestPayload, db: Session = Depends(get_db)):
    env = None
    if payload.environment_id:
        env = db.query(models.Environment).get(payload.environment_id)
    var_map = build_var_map(env)

    url = resolve_vars(payload.url, var_map)

    # query params
    params = {}
    for p in payload.params:
        if p.enabled and p.key:
            params[resolve_vars(p.key, var_map)] = resolve_vars(p.value, var_map)

    # headers
    headers = {}
    for h in payload.headers:
        if h.enabled and h.key:
            headers[resolve_vars(h.key, var_map)] = resolve_vars(h.value, var_map)

    # auth
    auth_data = payload.auth_data or {}
    if payload.auth_type == "bearer":
        token = resolve_vars(auth_data.get("token", ""), var_map)
        headers["Authorization"] = f"Bearer {token}"
    elif payload.auth_type == "basic":
        username = resolve_vars(auth_data.get("username", ""), var_map)
        password = resolve_vars(auth_data.get("password", ""), var_map)
        raw = f"{username}:{password}".encode()
        headers["Authorization"] = f"Basic {base64.b64encode(raw).decode()}"

    # attach stored cookies for this domain
    domain = _domain_of(url)
    if payload.use_cookies:
        cookies = _matching_cookies(db, domain)
        if cookies and "Cookie" not in headers:
            headers["Cookie"] = "; ".join(f"{c.name}={c.value}" for c in cookies)

    # body
    data = None
    json_body = None
    files = None
    if payload.body_mode == "raw":
        raw_resolved = resolve_vars(payload.body_raw, var_map)
        if payload.body_raw_type == "json":
            try:
                json_body = jsonlib.loads(raw_resolved) if raw_resolved.strip() else None
            except Exception:
                data = raw_resolved
                headers.setdefault("Content-Type", "application/json")
        else:
            data = raw_resolved
    elif payload.body_mode == "x-www-form-urlencoded":
        data = {
            resolve_vars(b.key, var_map): resolve_vars(b.value, var_map)
            for b in payload.body_form if b.enabled and b.key
        }
    elif payload.body_mode == "form-data":
        data = {
            resolve_vars(b.key, var_map): resolve_vars(b.value, var_map)
            for b in payload.body_form if b.enabled and b.key
        }

    snapshot = payload.dict()
    start = time.perf_counter()
    status_code = None
    error_msg = None
    resp_headers = {}
    resp_body_text = ""
    size_bytes = 0

    try:
        timeout = httpx.Timeout(payload.timeout_ms / 1000)
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            resp = client.request(
                payload.method.upper(),
                url,
                params=params or None,
                headers=headers or None,
                data=data if payload.body_mode != "raw" else (data if data else None),
                json=json_body if payload.body_mode == "raw" and json_body is not None else None,
            )
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        status_code = resp.status_code
        resp_headers = dict(resp.headers)
        resp_body_text = resp.text
        size_bytes = len(resp.content)

        if payload.use_cookies:
            set_cookie_raw = resp.headers.get_list("set-cookie") if hasattr(resp.headers, "get_list") else []
            if set_cookie_raw:
                _store_cookies(db, domain, set_cookie_raw)

        result = {
            "ok": True,
            "status_code": status_code,
            "status_text": resp.reason_phrase,
            "headers": resp_headers,
            "body": resp_body_text,
            "time_ms": elapsed_ms,
            "size_bytes": size_bytes,
            "resolved_url": str(resp.url),
        }
    except httpx.TimeoutException:
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        error_msg = "Request timed out."
        result = {"ok": False, "error": error_msg, "time_ms": elapsed_ms}
    except httpx.ConnectError:
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        error_msg = "Could not connect — check the URL and your network."
        result = {"ok": False, "error": error_msg, "time_ms": elapsed_ms}
    except Exception as e:
        elapsed_ms = int((time.perf_counter() - start) * 1000)
        error_msg = f"Request failed: {str(e)}"
        result = {"ok": False, "error": error_msg, "time_ms": elapsed_ms}

    # persist history regardless of success/failure
    history = models.HistoryEntry(
        method=payload.method.upper(),
        url=payload.url,
        request_snapshot=snapshot,
        status_code=status_code,
        response_time_ms=result.get("time_ms"),
        response_size_bytes=size_bytes if status_code else None,
        error=error_msg,
    )
    db.add(history)
    db.commit()
    db.refresh(history)
    result["history_id"] = history.id

    return result
