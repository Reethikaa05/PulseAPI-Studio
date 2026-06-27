from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class KV(BaseModel):
    key: str = ""
    value: str = ""
    enabled: bool = True


class CollectionCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    team_id: Optional[str] = None


class CollectionOut(BaseModel):
    id: str
    name: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True


class RequestPayload(BaseModel):
    name: str = "New Request"
    method: str = "GET"
    url: str = ""
    params: List[KV] = []
    headers: List[KV] = []
    body_mode: str = "none"
    body_raw: str = ""
    body_raw_type: str = "json"
    body_form: List[KV] = []
    auth_type: str = "none"
    auth_data: Dict[str, Any] = {}
    pre_request_script: str = ""
    test_script: str = ""
    mock_response_code: Optional[int] = 200
    mock_response_body: Optional[str] = '{"message": "Mock response"}'
    mock_response_headers: List[KV] = []


class SavedRequestOut(RequestPayload):
    id: str
    collection_id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class EnvVarIn(BaseModel):
    key: str
    value: str = ""
    enabled: bool = True


class EnvironmentCreate(BaseModel):
    name: str
    variables: List[EnvVarIn] = []


class EnvironmentOut(BaseModel):
    id: str
    name: str
    created_at: datetime
    variables: List[Dict[str, Any]]

    class Config:
        from_attributes = True


class SendRequestPayload(BaseModel):
    method: str
    url: str
    params: List[KV] = []
    headers: List[KV] = []
    body_mode: str = "none"
    body_raw: str = ""
    body_raw_type: str = "json"
    body_form: List[KV] = []
    auth_type: str = "none"
    auth_data: Dict[str, Any] = {}
    environment_id: Optional[str] = None
    timeout_ms: int = 30000
    use_cookies: bool = True


class CookieIn(BaseModel):
    domain: str
    name: str
    value: str = ""
    path: str = "/"


class CookieOut(CookieIn):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CollectionImport(BaseModel):
    postman_json: Dict[str, Any]


class TeamCreate(BaseModel):
    name: str
    description: Optional[str] = ""


class TeamOut(BaseModel):
    id: str
    name: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True


class TeamMemberCreate(BaseModel):
    email: str
    role: Optional[str] = "member"


class TeamMemberOut(BaseModel):
    id: str
    team_id: str
    email: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True


class MockServerCreate(BaseModel):
    name: str
    collection_id: str
    description: Optional[str] = ""


class MockServerOut(BaseModel):
    id: str
    name: str
    collection_id: str
    description: str
    created_at: datetime

    class Config:
        from_attributes = True


class MonitorCreate(BaseModel):
    name: str
    collection_id: str
    environment_id: Optional[str] = None
    schedule: Optional[str] = "1h"
    active: Optional[bool] = True


class MonitorOut(BaseModel):
    id: str
    name: str
    collection_id: str
    environment_id: Optional[str] = None
    schedule: str
    active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class MonitorRunOut(BaseModel):
    id: str
    monitor_id: str
    success: bool
    run_time_ms: int
    results: List[Any]
    created_at: datetime

    class Config:
        from_attributes = True
