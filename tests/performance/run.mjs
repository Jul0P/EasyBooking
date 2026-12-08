import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { availableParallelism, cpus, release, totalmem } from "node:os";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { bookingDate, BOOKING_TIME_ZONE } = require("@easybooking/shared");
const { createApp } = require("../../apps/api/dist/app.js");
const { createPool } = require("../../apps/api/dist/database/pool.js");

const caseIds = Array.from(
  { length: 10 },
  (_, index) => `PT-${String(index + 1).padStart(2, "0")}`,
);
const selectedCases = process.argv.slice(2);
const cases = selectedCases.length ? [...new Set(selectedCases)] : caseIds;
if (cases.some((id) => !caseIds.includes(id)))
  throw new Error("Choisissez un identifiant entre PT-01 et PT-10.");

const binary = "k6";
const k6 = execFileSync(binary, ["version"], {
  encoding: "utf8",
  windowsHide: true,
}).trim();
const outputRoot = resolve("test-results/performance");
await mkdir(outputRoot, { recursive: true });
const output = await mkdtemp(join(outputRoot, "run-"));
await chmod(output, 0o755);
const fixturePath = join(output, "fixtures.json");
const origin = "http://127.0.0.1:5174";
const password = `${randomUUID()} facile à tester`;
const runId = randomUUID();
const historyCount = 600;
const now = Date.now();
const dates = Array.from({ length: 4 }, (_, index) =>
  bookingDate(new Date(now + (2 + index) * 86_400_000)),
);
const pool = createPool("test");
const userIds = [];
const roomIds = [];
const cookies = [];
const results = [];
let server;

async function request(path, { body, cookie } = {}) {
  const response = await fetch(url + path, {
    method: body ? "POST" : "GET",
    headers: {
      Origin: origin,
      ...(body && { "Content-Type": "application/json" }),
      ...(cookie && { Cookie: cookie }),
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok)
    throw new Error(
      `${path} a répondu ${response.status} pendant la préparation.`,
    );
  return response;
}

async function runCase(testCase, raceSlot, roomId) {
  const file = join(output, `${testCase}.json`);
  const child = spawn(
    binary,
    ["run", "--quiet", "tests/performance/easybooking.js"],
    {
      env: {
        ...process.env,
        EASYBOOKING_PERF_CASE: testCase,
        EASYBOOKING_PERF_FIXTURES: fixturePath,
        EASYBOOKING_PERF_SUMMARY: file,
      },
      stdio: "inherit",
      windowsHide: true,
    },
  );
  const [exitCode, signal] = await once(child, "close");
  const report = await readFile(file, "utf8").then(JSON.parse, (error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  const metrics = report?.metrics;
  const p95 = metrics?.http_req_duration?.values["p(95)"];
  let savedReservations;
  if (testCase === "PT-08") {
    const { rowCount } = await pool.query(
      "SELECT id FROM reservations WHERE room_id = $1 AND start_time = $2",
      [roomId, raceSlot],
    );
    savedReservations = rowCount;
  }

  const result = {
    id: testCase,
    passed:
      exitCode === 0 &&
      p95 !== undefined &&
      (savedReservations === undefined || savedReservations === 1),
    exitCode,
    signal,
    requests: metrics?.http_reqs?.values.count,
    p95Ms: p95,
    p99Ms: metrics?.http_req_duration?.values["p(99)"],
    failureRate: metrics?.http_req_failed?.values.rate,
    durationMs: report?.state?.testRunDurationMs,
    phases: Object.fromEntries(
      Object.entries(metrics ?? {})
        .filter(([name]) => name.startsWith("http_req_duration{phase:"))
        .map(([name, metric]) => [name, metric.values["p(95)"]]),
    ),
    savedReservations,
    report: report ? `${testCase}.json` : undefined,
  };
  console.log(
    `${testCase} · ${result.passed ? "Réussi" : "Échec"} · p95 ${p95?.toFixed(2) ?? "indisponible"} ms`,
  );
  return result;
}

let url;
const startedAt = new Date().toISOString();
try {
  server = createApp(pool, {
    origin,
    sessionSecret: randomUUID(),
    sessionCookieName: "easybooking.perf.sid",
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  url = `http://127.0.0.1:${server.address().port}`;

  for (let index = 0; index < 50; index += 1) {
    const email = `perf-${runId}-${index}@example.com`;
    const body = { email, password };
    const registration = await request("/api/auth/register", {
      body: { ...body, username: "Compte de performance" },
    });
    userIds.push((await registration.json()).id);
    const login = await request("/api/auth/login", { body });
    const cookie = login.headers.getSetCookie()[0]?.split(";")[0];
    if (!cookie)
      throw new Error("Cookie de session absent pendant la préparation.");
    cookies.push(cookie);
  }

  const { rows } = await pool.query(
    "INSERT INTO rooms (name, capacity) SELECT $1 || ' ' || number, 4 FROM generate_series(1, 10) AS number RETURNING id",
    [`Chambre de performance ${runId}`],
  );
  roomIds.push(...rows.map(({ id }) => id));
  const roomId = roomIds[0];
  await pool.query(
    `INSERT INTO reservations (room_id, user_id, start_time)
     SELECT $1, $2, (($3::date - day_offset) + make_interval(hours => slot_hour)) AT TIME ZONE $4
     FROM generate_series(1, 60) AS day_offset CROSS JOIN generate_series(8, 17) AS slot_hour`,
    [roomIds[1], userIds[1], bookingDate(new Date(now)), BOOKING_TIME_ZONE],
  );

  const slots = [];
  for (const date of dates) {
    const response = await request(
      `/api/rooms/${roomId}/availability?date=${date}`,
      { cookie: cookies[0] },
    );
    slots.push(
      ...(await response.json()).slots.map(({ startTime }) => startTime),
    );
  }
  const raceSlot = slots[30];
  await writeFile(
    fixturePath,
    JSON.stringify({
      url,
      origin,
      cookies,
      roomId,
      date: dates[0],
      raceSlot,
      historyCount,
      credentials: { email: `perf-${runId}-0@example.com`, password },
      bookingSlots: slots.slice(0, 30),
    }),
    { mode: 0o600 },
  );

  const {
    rows: [{ server_version: postgres }],
  } = await pool.query("SHOW server_version");
  const metadata = {
    startedAt,
    node: process.version,
    os: `${process.platform} ${release()}`,
    cpu: cpus()[0]?.model,
    logicalCpus: availableParallelism(),
    memoryMiB: Math.round(totalmem() / 1024 / 1024),
    postgres,
    k6,
    fixture: { rooms: roomIds.length, users: userIds.length, historyCount },
  };

  console.log(`Résultats k6 dans ${output}`);
  for (const testCase of cases) {
    results.push(await runCase(testCase, raceSlot, roomId));
    await writeFile(
      join(output, "run-summary.json"),
      JSON.stringify({ ...metadata, results }, null, 2),
    );
  }
  if (results.some(({ passed }) => !passed)) process.exitCode = 1;
} finally {
  try {
    if (server?.listening)
      await new Promise((resolve) => server.close(resolve));
    if (roomIds.length) {
      await pool.query("DELETE FROM reservations WHERE room_id = ANY($1)", [
        roomIds,
      ]);
      await pool.query("DELETE FROM rooms WHERE id = ANY($1)", [roomIds]);
    }
    if (userIds.length) {
      await pool.query("DELETE FROM sessions WHERE sess->>'userId' = ANY($1)", [
        userIds.map(String),
      ]);
      await pool.query("DELETE FROM users WHERE id = ANY($1)", [userIds]);
    }
  } finally {
    await pool.end();
    await rm(fixturePath, { force: true });
  }
}
