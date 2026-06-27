from .database import SessionLocal, engine, Base
from . import models


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(models.Collection).count() > 0:
            return  # already seeded

        col = models.Collection(name="Sample APIs", description="Demo requests against public test APIs")
        db.add(col)
        db.flush()

        db.add(models.SavedRequest(
            collection_id=col.id,
            name="Get Posts (JSONPlaceholder)",
            method="GET",
            url="https://jsonplaceholder.typicode.com/posts",
            params=[{"key": "_limit", "value": "5", "enabled": True}],
            headers=[],
            body_mode="none",
        ))
        db.add(models.SavedRequest(
            collection_id=col.id,
            name="Get Single Post",
            method="GET",
            url="https://jsonplaceholder.typicode.com/posts/{{post_id}}",
            params=[],
            headers=[],
            body_mode="none",
        ))
        db.add(models.SavedRequest(
            collection_id=col.id,
            name="Create Post",
            method="POST",
            url="https://jsonplaceholder.typicode.com/posts",
            params=[],
            headers=[{"key": "Content-Type", "value": "application/json", "enabled": True}],
            body_mode="raw",
            body_raw_type="json",
            body_raw='{\n  "title": "Hello from the API client",\n  "body": "This is a test post.",\n  "userId": 1\n}',
        ))
        db.add(models.SavedRequest(
            collection_id=col.id,
            name="httpbin - Echo Headers",
            method="GET",
            url="https://httpbin.org/headers",
            params=[],
            headers=[{"key": "X-Custom-Header", "value": "{{api_key}}", "enabled": True}],
            body_mode="none",
        ))
        db.add(models.SavedRequest(
            collection_id=col.id,
            name="httpbin - Basic Auth Test",
            method="GET",
            url="https://httpbin.org/basic-auth/user/pass",
            params=[],
            headers=[],
            body_mode="none",
            auth_type="basic",
            auth_data={"username": "user", "password": "pass"},
        ))

        col2 = models.Collection(name="My Workspace", description="Empty starter collection")
        db.add(col2)

        env_dev = models.Environment(name="Development")
        db.add(env_dev)
        db.flush()
        db.add(models.EnvironmentVariable(environment_id=env_dev.id, key="base_url", value="https://jsonplaceholder.typicode.com", enabled=1))
        db.add(models.EnvironmentVariable(environment_id=env_dev.id, key="post_id", value="1", enabled=1))
        db.add(models.EnvironmentVariable(environment_id=env_dev.id, key="api_key", value="dev-key-123", enabled=1))

        env_prod = models.Environment(name="Production")
        db.add(env_prod)
        db.flush()
        db.add(models.EnvironmentVariable(environment_id=env_prod.id, key="base_url", value="https://api.example.com", enabled=1))
        db.add(models.EnvironmentVariable(environment_id=env_prod.id, key="post_id", value="1", enabled=1))
        db.add(models.EnvironmentVariable(environment_id=env_prod.id, key="api_key", value="prod-key-changeme", enabled=1))

        db.add(models.HistoryEntry(
            method="GET",
            url="https://jsonplaceholder.typicode.com/posts/1",
            request_snapshot={"method": "GET", "url": "https://jsonplaceholder.typicode.com/posts/1"},
            status_code=200,
            response_time_ms=142,
            response_size_bytes=292,
        ))
        db.add(models.HistoryEntry(
            method="GET",
            url="https://httpbin.org/get",
            request_snapshot={"method": "GET", "url": "https://httpbin.org/get"},
            status_code=200,
            response_time_ms=210,
            response_size_bytes=410,
        ))

        db.commit()
    finally:
        db.close()
