export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export interface KV {
  key: string;
  value: string;
  enabled: boolean;
}

export type BodyMode = "none" | "raw" | "form-data" | "x-www-form-urlencoded";
export type AuthType = "none" | "bearer" | "basic";

export interface RequestConfig {
  id?: string;
  collection_id?: string;
  name: string;
  method: Method;
  url: string;
  params: KV[];
  headers: KV[];
  body_mode: BodyMode;
  body_raw: string;
  body_raw_type: "json" | "text";
  body_form: KV[];
  auth_type: AuthType;
  auth_data: Record<string, string>;
  pre_request_script: string;
  test_script: string;
  mock_response_code?: number;
  mock_response_body?: string;
  mock_response_headers?: KV[];
}

export interface Cookie {
  id: string;
  domain: string;
  name: string;
  value: string;
  path: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  created_at: string;
  requests: RequestConfig[];
}

export interface EnvVariable {
  id?: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface Environment {
  id: string;
  name: string;
  created_at: string;
  variables: EnvVariable[];
}

export interface HistoryEntry {
  id: string;
  method: string;
  url: string;
  request_snapshot: any;
  status_code: number | null;
  response_time_ms: number | null;
  response_size_bytes: number | null;
  error: string | null;
  created_at: string;
}

export interface SendResult {
  ok: boolean;
  status_code?: number;
  status_text?: string;
  headers?: Record<string, string>;
  body?: string;
  time_ms?: number;
  size_bytes?: number;
  resolved_url?: string;
  error?: string;
  history_id?: string;
}

export function emptyRequest(): RequestConfig {
  return {
    name: "Untitled Request",
    method: "GET",
    url: "",
    params: [{ key: "", value: "", enabled: true }],
    headers: [{ key: "", value: "", enabled: true }],
    body_mode: "none",
    body_raw: "",
    body_raw_type: "json",
    body_form: [{ key: "", value: "", enabled: true }],
    auth_type: "none",
    auth_data: {},
    pre_request_script: "",
    test_script: "",
    mock_response_code: 200,
    mock_response_body: '{"message": "Mock response"}',
    mock_response_headers: [{ key: "Content-Type", value: "application/json", enabled: true }],
  };
}

export const METHOD_COLORS: Record<string, string> = {
  GET: "text-pm-get",
  POST: "text-pm-post",
  PUT: "text-pm-put",
  PATCH: "text-pm-patch",
  DELETE: "text-pm-del",
  HEAD: "text-pm-textDim",
  OPTIONS: "text-pm-textDim",
};

export interface Team {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  email: string;
  role: string;
  created_at: string;
}

export interface MockServer {
  id: string;
  name: string;
  collection_id: string;
  description: string;
  created_at: string;
}

export interface Monitor {
  id: string;
  name: string;
  collection_id: string;
  collection_name?: string;
  environment_id?: string;
  environment_name?: string;
  schedule: string;
  active: boolean;
  created_at: string;
  last_run?: {
    id: string;
    success: boolean;
    run_time_ms: number;
    created_at: string;
  } | null;
  recent_runs?: Array<{
    id: string;
    success: boolean;
    run_time_ms: number;
    created_at: string;
  }>;
}

export interface MonitorRun {
  id: string;
  monitor_id: string;
  success: boolean;
  run_time_ms: number;
  created_at: string;
  results: Array<{
    request_name: string;
    method: string;
    url: string;
    status_code: number | null;
    time_ms: number;
    error: string | null;
    tests_passed: boolean;
    tests: Array<{
      name: string;
      passed: boolean;
      error?: string;
    }>;
  }>;
}
