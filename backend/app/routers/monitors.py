from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import time
import base64
import json as jsonlib
import subprocess
import os
import httpx
from .. import models, schemas
from ..database import get_db
from ..varutils import resolve_vars, build_var_map

router = APIRouter(prefix="/api/monitors", tags=["monitors"])


def execute_monitor(db: Session, monitor: models.Monitor) -> models.MonitorRun:
    collection = db.query(models.Collection).get(monitor.collection_id)
    if not collection:
        raise ValueError("Collection not found")
        
    env = None
    if monitor.environment_id:
        env = db.query(models.Environment).get(monitor.environment_id)
        
    var_map = build_var_map(env)
    
    run_results = []
    total_time_ms = 0
    all_success = True
    
    start_run = time.perf_counter()
    
    # Run requests sequentially
    for r in collection.requests:
        req_start = time.perf_counter()
        
        # Resolve variables
        url = resolve_vars(r.url, var_map)
        
        # Params
        params = {}
        for p in (r.params or []):
            if p.get("enabled", True) and p.get("key"):
                params[resolve_vars(p["key"], var_map)] = resolve_vars(p.get("value", ""), var_map)
                
        # Headers
        headers = {}
        for h in (r.headers or []):
            if h.get("enabled", True) and h.get("key"):
                headers[resolve_vars(h["key"], var_map)] = resolve_vars(h.get("value", ""), var_map)
                
        # Auth
        auth_data = r.auth_data or {}
        if r.auth_type == "bearer":
            token = resolve_vars(auth_data.get("token", ""), var_map)
            headers["Authorization"] = f"Bearer {token}"
        elif r.auth_type == "basic":
            username = resolve_vars(auth_data.get("username", ""), var_map)
            password = resolve_vars(auth_data.get("password", ""), var_map)
            raw = f"{username}:{password}".encode()
            headers["Authorization"] = f"Basic {base64.b64encode(raw).decode()}"
            
        # Body
        data = None
        json_body = None
        if r.body_mode == "raw":
            raw_resolved = resolve_vars(r.body_raw or "", var_map)
            if r.body_raw_type == "json":
                try:
                    json_body = jsonlib.loads(raw_resolved) if raw_resolved.strip() else None
                except Exception:
                    data = raw_resolved
                    headers.setdefault("Content-Type", "application/json")
            else:
                data = raw_resolved
        elif r.body_mode in ("form-data", "x-www-form-urlencoded"):
            data = {
                resolve_vars(b["key"], var_map): resolve_vars(b.get("value", ""), var_map)
                for b in (r.body_form or []) if b.get("enabled", True) and b.get("key")
            }
            
        status_code = None
        elapsed_ms = 0
        error_msg = None
        resp_text = ""
        resp_headers = {}
        
        try:
            timeout = httpx.Timeout(10.0)  # 10s default for monitor
            with httpx.Client(timeout=timeout, follow_redirects=True) as client:
                resp = client.request(
                    r.method.upper(),
                    url,
                    params=params or None,
                    headers=headers or None,
                    data=data if r.body_mode != "raw" else (data if data else None),
                    json=json_body if r.body_mode == "raw" and json_body is not None else None,
                )
            elapsed_ms = int((time.perf_counter() - req_start) * 1000)
            status_code = resp.status_code
            resp_text = resp.text
            resp_headers = dict(resp.headers)
        except Exception as e:
            elapsed_ms = int((time.perf_counter() - req_start) * 1000)
            error_msg = str(e)
            all_success = False
            
        # Execute tests via Node.js helper
        test_results = []
        if not error_msg and r.test_script and r.test_script.strip():
            runner_path = os.path.join(os.path.dirname(__file__), "..", "monitor_runner.js")
            response_json = jsonlib.dumps({
                "code": status_code,
                "responseTime": elapsed_ms,
                "headers": resp_headers,
                "body": resp_text
            })
            env_json = jsonlib.dumps(var_map)
            
            try:
                res = subprocess.run(
                    ["node", runner_path, r.test_script, response_json, env_json],
                    capture_output=True,
                    text=True,
                    encoding="utf-8"
                )
                if res.returncode == 0:
                    runner_out = jsonlib.loads(res.stdout)
                    test_results = runner_out.get("results", [])
                    var_map.update(runner_out.get("envVars", {}))
                else:
                    test_results = [{"name": "Test Runner Exception", "passed": False, "error": res.stderr}]
                    all_success = False
            except Exception as ex:
                test_results = [{"name": "Test Runner Setup Error", "passed": False, "error": str(ex)}]
                all_success = False
                
        # Check if all tests passed
        tests_passed = True
        for t in test_results:
            if not t.get("passed", False):
                tests_passed = False
                all_success = False
                
        if error_msg:
            tests_passed = False
            
        total_time_ms += elapsed_ms
        run_results.append({
            "request_name": r.name,
            "method": r.method,
            "url": url,
            "status_code": status_code,
            "time_ms": elapsed_ms,
            "error": error_msg,
            "tests_passed": tests_passed,
            "tests": test_results
        })
        
    total_elapsed_run = int((time.perf_counter() - start_run) * 1000)
    
    run_entry = models.MonitorRun(
        monitor_id=monitor.id,
        success=1 if all_success else 0,
        run_time_ms=total_elapsed_run,
        results=run_results
    )
    db.add(run_entry)
    db.commit()
    db.refresh(run_entry)
    return run_entry


@router.get("")
def list_monitors(db: Session = Depends(get_db)):
    monitors = db.query(models.Monitor).order_by(models.Monitor.created_at).all()
    result = []
    for m in monitors:
        runs = db.query(models.MonitorRun).filter(models.MonitorRun.monitor_id == m.id).order_by(models.MonitorRun.created_at.desc()).limit(10).all()
        result.append({
            "id": m.id,
            "name": m.name,
            "collection_id": m.collection_id,
            "collection_name": m.collection.name if m.collection else "Unknown",
            "environment_id": m.environment_id,
            "environment_name": m.environment.name if m.environment else "No Environment",
            "schedule": m.schedule,
            "active": bool(m.active),
            "created_at": m.created_at,
            "last_run": {
                "id": runs[0].id,
                "success": bool(runs[0].success),
                "run_time_ms": runs[0].run_time_ms,
                "created_at": runs[0].created_at
            } if runs else None,
            "recent_runs": [
                {
                    "id": r.id,
                    "success": bool(r.success),
                    "run_time_ms": r.run_time_ms,
                    "created_at": r.created_at
                }
                for r in runs
            ]
        })
    return result


@router.post("", response_model=schemas.MonitorOut)
def create_monitor(payload: schemas.MonitorCreate, db: Session = Depends(get_db)):
    # Verify collection exists
    col = db.query(models.Collection).get(payload.collection_id)
    if not col:
        raise HTTPException(400, "Collection not found")
        
    monitor = models.Monitor(
        name=payload.name,
        collection_id=payload.collection_id,
        environment_id=payload.environment_id,
        schedule=payload.schedule or "1h",
        active=1 if payload.active else 0
    )
    db.add(monitor)
    db.commit()
    db.refresh(monitor)
    return monitor


@router.delete("/{monitor_id}")
def delete_monitor(monitor_id: str, db: Session = Depends(get_db)):
    monitor = db.query(models.Monitor).get(monitor_id)
    if not monitor:
        raise HTTPException(404, "Monitor not found")
    db.delete(monitor)
    db.commit()
    return {"ok": True}


@router.post("/{monitor_id}/run")
def run_monitor_endpoint(monitor_id: str, db: Session = Depends(get_db)):
    monitor = db.query(models.Monitor).get(monitor_id)
    if not monitor:
        raise HTTPException(404, "Monitor not found")
    try:
        run_res = execute_monitor(db, monitor)
        return {
            "id": run_res.id,
            "success": bool(run_res.success),
            "run_time_ms": run_res.run_time_ms,
            "results": run_res.results,
            "created_at": run_res.created_at
        }
    except Exception as e:
        raise HTTPException(500, f"Monitor execution failed: {str(e)}")


@router.get("/{monitor_id}/runs")
def list_monitor_runs(monitor_id: str, db: Session = Depends(get_db)):
    runs = db.query(models.MonitorRun).filter(models.MonitorRun.monitor_id == monitor_id).order_by(models.MonitorRun.created_at.desc()).all()
    return [
        {
            "id": r.id,
            "success": bool(r.success),
            "run_time_ms": r.run_time_ms,
            "created_at": r.created_at,
            "results": r.results
        }
        for r in runs
    ]
