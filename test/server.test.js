'use strict';

// Acceptance: the web boilerplate builds, runs, and deploys without
// modification. This exercises "runs" directly (starts the real server on
// an ephemeral port and makes real HTTP requests against it) —
// build/deploy are exercised via `npm install`/`docker build`, not
// meaningfully unit-testable here.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server');

test('GET /health returns {"status":"ok"}', async () => {
  const app = createApp();
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  } finally {
    server.close();
  }
});

test('GET / serves the static index page', async () => {
  const app = createApp();
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.match(body, /Hello, web\./);
  } finally {
    server.close();
  }
});

test('GET /version returns the package.json version as JSON', async () => {
  const saved = process.env.APP_VERSION;
  delete process.env.APP_VERSION;
  const app = createApp();
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/version`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /application\/json/);
    const { version } = require('../package.json');
    assert.deepEqual(await res.json(), { version });
  } finally {
    server.close();
    if (saved !== undefined) process.env.APP_VERSION = saved;
  }
});

test('GET /version prefers APP_VERSION when set', async () => {
  const saved = process.env.APP_VERSION;
  process.env.APP_VERSION = '1.2.3-build.42';
  const app = createApp();
  const server = app.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/version`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { version: '1.2.3-build.42' });
  } finally {
    server.close();
    if (saved === undefined) delete process.env.APP_VERSION;
    else process.env.APP_VERSION = saved;
  }
});
