import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, Text, ForeignKey, DateTime, JSON
from sqlalchemy.orm import relationship
from .database import Base


def gen_id():
    return str(uuid.uuid4())


class Collection(Base):
    __tablename__ = "collections"
    id = Column(String, primary_key=True, default=gen_id)
    team_id = Column(String, ForeignKey("teams.id"), nullable=True)
    name = Column(String, nullable=False)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    requests = relationship(
        "SavedRequest", back_populates="collection", cascade="all, delete-orphan"
    )
    team = relationship("Team", back_populates="collections")


class SavedRequest(Base):
    __tablename__ = "saved_requests"
    id = Column(String, primary_key=True, default=gen_id)
    collection_id = Column(String, ForeignKey("collections.id"), nullable=False)
    name = Column(String, nullable=False)
    method = Column(String, default="GET")
    url = Column(String, default="")
    params = Column(JSON, default=list)        # [{key, value, enabled}]
    headers = Column(JSON, default=list)        # [{key, value, enabled}]
    body_mode = Column(String, default="none")  # none | raw | form-data | x-www-form-urlencoded
    body_raw = Column(Text, default="")
    body_raw_type = Column(String, default="json")  # json | text
    body_form = Column(JSON, default=list)       # [{key, value, enabled}]
    auth_type = Column(String, default="none")   # none | bearer | basic
    auth_data = Column(JSON, default=dict)        # {token} or {username, password}
    pre_request_script = Column(Text, default="")
    test_script = Column(Text, default="")
    mock_response_code = Column(Integer, default=200)
    mock_response_body = Column(Text, default='{"message": "Mock response"}')
    mock_response_headers = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    collection = relationship("Collection", back_populates="requests")


class Cookie(Base):
    __tablename__ = "cookies"
    id = Column(String, primary_key=True, default=gen_id)
    domain = Column(String, nullable=False)
    name = Column(String, nullable=False)
    value = Column(String, default="")
    path = Column(String, default="/")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class Environment(Base):
    __tablename__ = "environments"
    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    variables = relationship(
        "EnvironmentVariable", back_populates="environment", cascade="all, delete-orphan"
    )


class EnvironmentVariable(Base):
    __tablename__ = "environment_variables"
    id = Column(String, primary_key=True, default=gen_id)
    environment_id = Column(String, ForeignKey("environments.id"), nullable=False)
    key = Column(String, nullable=False)
    value = Column(String, default="")
    enabled = Column(Integer, default=1)

    environment = relationship("Environment", back_populates="variables")


class HistoryEntry(Base):
    __tablename__ = "history"
    id = Column(String, primary_key=True, default=gen_id)
    method = Column(String)
    url = Column(String)
    request_snapshot = Column(JSON, default=dict)   # full request config used
    status_code = Column(Integer, nullable=True)
    response_time_ms = Column(Integer, nullable=True)
    response_size_bytes = Column(Integer, nullable=True)
    error = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Team(Base):
    __tablename__ = "teams"
    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    members = relationship("TeamMember", back_populates="team", cascade="all, delete-orphan")
    collections = relationship("Collection", back_populates="team")


class TeamMember(Base):
    __tablename__ = "team_members"
    id = Column(String, primary_key=True, default=gen_id)
    team_id = Column(String, ForeignKey("teams.id"), nullable=False)
    email = Column(String, nullable=False)
    role = Column(String, default="member")  # admin | member
    created_at = Column(DateTime, default=datetime.utcnow)

    team = relationship("Team", back_populates="members")


class MockServer(Base):
    __tablename__ = "mock_servers"
    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    collection_id = Column(String, ForeignKey("collections.id"), nullable=False)
    description = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    collection = relationship("Collection")


class Monitor(Base):
    __tablename__ = "monitors"
    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    collection_id = Column(String, ForeignKey("collections.id"), nullable=False)
    environment_id = Column(String, ForeignKey("environments.id"), nullable=True)
    schedule = Column(String, default="1h")  # 5m, 15m, 1h, 1d
    active = Column(Integer, default=1)  # 1 for True, 0 for False
    created_at = Column(DateTime, default=datetime.utcnow)

    collection = relationship("Collection")
    environment = relationship("Environment")
    runs = relationship("MonitorRun", back_populates="monitor", cascade="all, delete-orphan")


class MonitorRun(Base):
    __tablename__ = "monitor_runs"
    id = Column(String, primary_key=True, default=gen_id)
    monitor_id = Column(String, ForeignKey("monitors.id"), nullable=False)
    success = Column(Integer, default=1)  # 1 for True, 0 for False
    run_time_ms = Column(Integer, default=0)
    results = Column(JSON, default=list)  # [{request_name, method, url, status_code, time_ms, tests: [{name, passed, error}]}]
    created_at = Column(DateTime, default=datetime.utcnow)

    monitor = relationship("Monitor", back_populates="runs")
