from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import datetime

from .database import engine, Base, SessionLocal
from .routers import collections, environments, history, proxy, cookies, teams, mocks, monitors
from .routers.monitors import execute_monitor
from . import models
from .seed import seed

Base.metadata.create_all(bind=engine)
seed()

app = FastAPI(title="API Client Platform Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(collections.router)
app.include_router(environments.router)
app.include_router(history.router)
app.include_router(proxy.router)
app.include_router(cookies.router)
app.include_router(teams.router)
app.include_router(mocks.router)
app.include_router(monitors.router)


async def monitor_scheduler():
    await asyncio.sleep(5)  # Let the server warm up
    while True:
        try:
            db = SessionLocal()
            try:
                active_monitors = db.query(models.Monitor).filter(models.Monitor.active == 1).all()
                now = datetime.datetime.utcnow()
                for m in active_monitors:
                    last_run = db.query(models.MonitorRun).filter(models.MonitorRun.monitor_id == m.id).order_by(models.MonitorRun.created_at.desc()).first()
                    
                    interval_seconds = 3600  # Default 1h
                    if m.schedule == "5m":
                        interval_seconds = 300
                    elif m.schedule == "15m":
                        interval_seconds = 900
                    elif m.schedule == "1h":
                        interval_seconds = 3600
                    elif m.schedule == "1d":
                        interval_seconds = 86400
                        
                    should_run = False
                    if not last_run:
                        should_run = True
                    else:
                        elapsed = (now - last_run.created_at).total_seconds()
                        if elapsed >= interval_seconds:
                            should_run = True
                            
                    if should_run:
                        # Run monitor execution in thread executor to avoid blocking the event loop
                        loop = asyncio.get_event_loop()
                        await loop.run_in_executor(None, execute_monitor, db, m)
            finally:
                db.close()
        except Exception as e:
            pass  # Fail silently in the background loop
            
        await asyncio.sleep(10)  # Check every 10 seconds


@app.on_event("startup")
async def startup_event():
    asyncio.create_task(monitor_scheduler())


@app.get("/api/health")
def health():
    return {"status": "ok"}
