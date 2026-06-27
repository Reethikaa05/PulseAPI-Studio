// Node.js test execution helper for backend Monitors.
// Usage: node monitor_runner.js "<script>" "<responseDataJson>" "<envVarsJson>"

const fs = require('fs');

if (process.argv.length < 4) {
  console.log(JSON.stringify([]));
  process.exit(0);
}

const script = process.argv[2] || '';
const responseDataJson = process.argv[3] || '{}';
const envVarsJson = process.argv[4] || '{}';

let responseData = {};
let envVars = {};

try {
  responseData = JSON.parse(responseDataJson);
} catch (e) {}

try {
  envVars = JSON.parse(envVarsJson);
} catch (e) {}

const results = [];

// Lightweight mockup of the Postman 'pm' object
const pm = {
  environment: {
    get: (key) => envVars[key],
    set: (key, value) => {
      envVars[key] = String(value);
    }
  },
  variables: {
    get: (key) => envVars[key],
    set: (key, value) => {
      envVars[key] = String(value);
    }
  },
  response: {
    code: responseData.code || 0,
    status: responseData.code || 0,
    responseTime: responseData.responseTime || 0,
    headers: responseData.headers || {},
    text: () => responseData.body || '',
    json: () => {
      return JSON.parse(responseData.body || '{}');
    }
  },
  test: (name, fn) => {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (e) {
      results.push({ name, passed: false, error: e?.message || String(e) });
    }
  },
  expect: (actual) => ({
    to: {
      equal: (expected) => {
        if (actual !== expected) {
          throw new Error(`expected ${actual} to equal ${expected}`);
        }
      },
      eql: (expected) => {
        if (JSON.stringify(actual) !== JSON.stringify(expected)) {
          throw new Error(`expected ${JSON.stringify(actual)} to eql ${JSON.stringify(expected)}`);
        }
      }
    }
  })
};

try {
  // Execute the test script in a scoped function
  const fn = new Function('pm', `"use strict";\n${script}`);
  fn(pm);
} catch (e) {
  // Catch script-level errors (syntax error, runtime error outside tests)
  results.push({
    name: "Script Execution",
    passed: false,
    error: e?.message || String(e)
  });
}

// Print results as JSON
console.log(JSON.stringify({
  results: results,
  envVars: envVars
}));
