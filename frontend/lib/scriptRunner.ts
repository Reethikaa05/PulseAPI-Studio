// A lightweight, browser-sandboxed runner for Postman-style pre-request/test scripts.
// Scripts run via `new Function(...)` with only an explicit `pm` object exposed —
// no access to window, document, fetch, or the surrounding closure scope.

export interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

export interface ScriptEnv {
  get: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
  vars: Record<string, string>;
}

export function makeEnvProxy(initial: Record<string, string>): ScriptEnv {
  const vars = { ...initial };
  return {
    vars,
    get: (key: string) => vars[key],
    set: (key: string, value: string) => {
      vars[key] = value;
    },
  };
}

export function runPreRequestScript(script: string, env: ScriptEnv): { error?: string } {
  if (!script || !script.trim()) return {};
  try {
    const pm = {
      environment: { get: env.get, set: env.set },
      variables: { get: env.get, set: env.set },
    };
    // eslint-disable-next-line no-new-func
    const fn = new Function("pm", `"use strict";\n${script}`);
    fn(pm);
    return {};
  } catch (e: any) {
    return { error: e?.message || String(e) };
  }
}

export function runTestScript(
  script: string,
  env: ScriptEnv,
  response: { code: number; body: string; headers: Record<string, string>; responseTime: number }
): { results: TestResult[]; error?: string } {
  if (!script || !script.trim()) return { results: [] };
  const results: TestResult[] = [];
  try {
    let parsedJson: any = undefined;
    let jsonError = false;
    const pm = {
      environment: { get: env.get, set: env.set },
      variables: { get: env.get, set: env.set },
      response: {
        code: response.code,
        status: response.code,
        responseTime: response.responseTime,
        headers: response.headers,
        text: () => response.body,
        json: () => {
          if (parsedJson !== undefined) return parsedJson;
          try {
            parsedJson = JSON.parse(response.body);
          } catch {
            jsonError = true;
            throw new Error("Response body is not valid JSON");
          }
          return parsedJson;
        },
      },
      test: (name: string, fn: () => void) => {
        try {
          fn();
          results.push({ name, passed: true });
        } catch (e: any) {
          results.push({ name, passed: false, error: e?.message || String(e) });
        }
      },
      expect: (actual: any) => ({
        to: {
          equal: (expected: any) => {
            if (actual !== expected) throw new Error(`expected ${actual} to equal ${expected}`);
          },
          eql: (expected: any) => {
            if (JSON.stringify(actual) !== JSON.stringify(expected)) {
              throw new Error(`expected ${JSON.stringify(actual)} to eql ${JSON.stringify(expected)}`);
            }
          },
        },
      }),
    };
    // eslint-disable-next-line no-new-func
    const fn = new Function("pm", `"use strict";\n${script}`);
    fn(pm);
    return { results };
  } catch (e: any) {
    return { results, error: e?.message || String(e) };
  }
}
