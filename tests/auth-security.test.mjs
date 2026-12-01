import test from "node:test";
import assert from "node:assert/strict";

process.env.MINERVA_LOCAL_DB = "1";

const { resolveCorsOrigin, consumeDbRateLimit, handleDataRequest } = await import("../data-server.mjs");

function mockReqRes({ method = "POST", url = "/api/health", body, headers = {} }) {
  const req = {
    method,
    url,
    headers: { host: "127.0.0.1:5174", ...headers },
    socket: { remoteAddress: headers["x-forwarded-for"] || "127.0.0.1" },
    body,
  };
  let status = 200;
  let responseHeaders = {};
  let rawBody = "";
  const res = {
    writeHead(code, hdrs = {}) {
      status = code;
      responseHeaders = hdrs;
    },
    end(chunk = "") {
      rawBody += String(chunk);
    },
  };
  return {
    req,
    res,
    result() {
      let json = null;
      try {
        json = JSON.parse(rawBody);
      } catch {}
      return { status, headers: responseHeaders, json, rawBody };
    },
  };
}

test("CORS permite origem oficial e localhost, mas não reflete origem desconhecida", () => {
  assert.equal(resolveCorsOrigin("https://minerva-liart.vercel.app"), "https://minerva-liart.vercel.app");
  assert.equal(resolveCorsOrigin("http://localhost:5174"), "http://localhost:5174");
  assert.equal(resolveCorsOrigin("http://127.0.0.1:5174"), "http://127.0.0.1:5174");
  assert.notEqual(resolveCorsOrigin("https://evil.example.com"), "https://evil.example.com");
});

test("rate limit bloqueia após o teto de tentativas", async () => {
  const key = `test:limit:${Date.now()}:${Math.random()}`;
  const a = await consumeDbRateLimit(key, 2, 60_000);
  const b = await consumeDbRateLimit(key, 2, 60_000);
  const c = await consumeDbRateLimit(key, 2, 60_000);
  assert.equal(a.allowed, true);
  assert.equal(b.allowed, true);
  assert.equal(c.allowed, false);
  assert.ok(c.retryAfterSeconds >= 1);
});

test("cadastro exige senha com pelo menos 6 caracteres", async () => {
  const ip = `10.0.0.${Math.floor(Math.random() * 200 + 20)}`;
  const ctx = mockReqRes({
    method: "POST",
    url: "/api/register",
    headers: { "x-forwarded-for": ip },
    body: { name: `aluno_curto_${Date.now()}`, password: "123" },
  });
  await handleDataRequest(ctx.req, ctx.res);
  const out = ctx.result();
  assert.equal(out.status, 400);
  assert.match(out.json?.error || "", /6 caracteres/);
});

test("cadastro devolve código de recuperação e /api/recover troca a senha", async () => {
  const ip = `10.0.1.${Math.floor(Math.random() * 200 + 20)}`;
  const username = `aluno_rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const reg = mockReqRes({
    method: "POST",
    url: "/api/register",
    headers: { "x-forwarded-for": ip },
    body: { name: username, password: "senha-inicial-1" },
  });
  await handleDataRequest(reg.req, reg.res);
  const regOut = reg.result();
  assert.equal(regOut.status, 201);
  assert.match(regOut.json?.recoveryCode || "", /^MNV-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  const rec = mockReqRes({
    method: "POST",
    url: "/api/recover",
    headers: { "x-forwarded-for": ip },
    body: { name: username, recoveryCode: regOut.json.recoveryCode, newPassword: "nova-senha-segura" },
  });
  await handleDataRequest(rec.req, rec.res);
  const recOut = rec.result();
  assert.equal(recOut.status, 200);
  assert.ok(recOut.json?.token);
  assert.notEqual(recOut.json?.recoveryCode, regOut.json.recoveryCode);

  const oldLogin = mockReqRes({
    method: "POST",
    url: "/api/login",
    headers: { "x-forwarded-for": ip },
    body: { name: username, password: "senha-inicial-1" },
  });
  await handleDataRequest(oldLogin.req, oldLogin.res);
  assert.equal(oldLogin.result().status, 401);

  const newLogin = mockReqRes({
    method: "POST",
    url: "/api/login",
    headers: { "x-forwarded-for": ip },
    body: { name: username, password: "nova-senha-segura" },
  });
  await handleDataRequest(newLogin.req, newLogin.res);
  assert.equal(newLogin.result().status, 200);
});
