import { RequestConfig } from "./types";

function buildUrlWithParams(req: RequestConfig): string {
  const enabledParams = req.params.filter((p) => p.enabled && p.key);
  if (!enabledParams.length) return req.url;
  const sep = req.url.includes("?") ? "&" : "?";
  return req.url + sep + enabledParams.map((p) => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`).join("&");
}

function headerLines(req: RequestConfig): [string, string][] {
  const lines: [string, string][] = req.headers
    .filter((h) => h.enabled && h.key)
    .map((h) => [h.key, h.value] as [string, string]);
  if (req.auth_type === "bearer" && req.auth_data.token) {
    lines.push(["Authorization", `Bearer ${req.auth_data.token}`]);
  }
  return lines;
}

function bodyString(req: RequestConfig): string | null {
  if (req.body_mode === "raw") return req.body_raw || null;
  if (req.body_mode === "form-data" || req.body_mode === "x-www-form-urlencoded") {
    const rows = req.body_form.filter((b) => b.enabled && b.key);
    if (!rows.length) return null;
    return rows.map((b) => `${b.key}=${b.value}`).join("&");
  }
  return null;
}

export function generateCurl(req: RequestConfig): string {
  const url = buildUrlWithParams(req);
  let cmd = `curl -X ${req.method} "${url}"`;
  for (const [k, v] of headerLines(req)) cmd += ` \\\n  -H "${k}: ${v}"`;
  if (req.auth_type === "basic") {
    cmd += ` \\\n  -u "${req.auth_data.username || ""}:${req.auth_data.password || ""}"`;
  }
  const body = bodyString(req);
  if (body) cmd += ` \\\n  -d '${body.replace(/'/g, "'\\''")}'`;
  return cmd;
}

export function generateFetch(req: RequestConfig): string {
  const url = buildUrlWithParams(req);
  const headers: Record<string, string> = {};
  for (const [k, v] of headerLines(req)) headers[k] = v;
  if (req.auth_type === "basic") {
    headers["Authorization"] = `Basic <base64(${req.auth_data.username || ""}:${req.auth_data.password || ""})>`;
  }
  const body = bodyString(req);
  const opts: any = { method: req.method, headers };
  if (body) opts.body = body;
  return `fetch(${JSON.stringify(url)}, ${JSON.stringify(opts, null, 2)})\n  .then((res) => res.json())\n  .then((data) => console.log(data));`;
}

export function generatePython(req: RequestConfig): string {
  const url = buildUrlWithParams(req);
  const headers: Record<string, string> = {};
  for (const [k, v] of headerLines(req)) headers[k] = v;
  const body = bodyString(req);
  let lines = [`import requests`, ``, `url = ${JSON.stringify(url)}`];
  lines.push(`headers = ${JSON.stringify(headers, null, 4).replace(/"/g, "'")}`);
  if (req.auth_type === "basic") {
    lines.push(`auth = (${JSON.stringify(req.auth_data.username || "")}, ${JSON.stringify(req.auth_data.password || "")})`);
  }
  if (body) lines.push(`data = ${JSON.stringify(body)}`);
  let call = `response = requests.request(${JSON.stringify(req.method)}, url, headers=headers`;
  if (body) call += ", data=data";
  if (req.auth_type === "basic") call += ", auth=auth";
  call += ")";
  lines.push(``, call, `print(response.status_code)`, `print(response.text)`);
  return lines.join("\n");
}

export type SnippetLang = "curl" | "fetch" | "python";

export function generateSnippet(lang: SnippetLang, req: RequestConfig): string {
  if (lang === "curl") return generateCurl(req);
  if (lang === "fetch") return generateFetch(req);
  return generatePython(req);
}
