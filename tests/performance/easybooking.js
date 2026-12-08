import { check, sleep } from "k6";
import execution from "k6/execution";
import http from "k6/http";

const fixtures = JSON.parse(open(__ENV.EASYBOOKING_PERF_FIXTURES));
const testCase = __ENV.EASYBOOKING_PERF_CASE;
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(fixtures.url)) {
  throw new Error(
    "Les scénarios de charge utilisent exclusivement l’API de test locale.",
  );
}

const samples = {
  executor: "per-vu-iterations",
  vus: 1,
  iterations: 30,
  maxDuration: "1m",
};
const load = { executor: "constant-vus", gracefulStop: "5s" };
const profiles = {
  "PT-01": samples,
  "PT-02": samples,
  "PT-03": samples,
  "PT-04": samples,
  "PT-05": samples,
  "PT-06": { ...load, vus: 10, duration: "30s" },
  "PT-07": { ...load, vus: 50, duration: "30s" },
  "PT-08": { ...samples, iterations: 1 },
  "PT-09": {
    executor: "ramping-vus",
    startVUs: 10,
    stages: [
      { duration: "5s", target: 10 },
      { duration: "1s", target: 50 },
      { duration: "10s", target: 50 },
      { duration: "1s", target: 10 },
      { duration: "8s", target: 10 },
    ],
    gracefulRampDown: "0s",
    gracefulStop: "5s",
  },
  "PT-10": { ...load, vus: 10, duration: "5m" },
};

if (!profiles[testCase]) throw new Error("Cas de performance inconnu.");

const phases = {
  "PT-09": ["initial", "pic", "retour"],
  "PT-10": ["initial", "stabilise", "fin"],
};
const thresholds = {
  http_req_duration: ["p(95)<=500"],
  http_req_failed: ["rate<=0.01"],
  checks: ["rate==1"],
  iterations: ["count>=1"],
};

if (profiles[testCase].iterations) {
  thresholds.iterations = [`count==${profiles[testCase].iterations}`];
}

for (const phase of phases[testCase] ?? []) {
  thresholds[`http_req_duration{phase:${phase}}`] = ["p(95)<=500"];
}

export const options = {
  scenarios: { performance: profiles[testCase] },
  thresholds,
  summaryTrendStats: ["avg", "med", "p(95)", "p(99)", "max"],
};

const expectedRace = http.expectedStatuses(201, 409);
const roomPath = `/api/rooms/${fixtures.roomId}/availability?date=${fixtures.date}`;
const catalogPath = `/api/rooms?date=${fixtures.date}`;
const historyPath = "/api/reservations/me";

function get(path, cookie, phase, validate) {
  const response = http.get(fixtures.url + path, {
    headers: { Cookie: cookie },
    tags: { phase },
  });
  check(response, {
    "Lecture avec réponse attendue": (res) =>
      res.status === 200 && (!validate || validate(res.json())),
  });
}

function bookingRequest(cookie, startTime, responseCallback) {
  return {
    method: "POST",
    url: `${fixtures.url}/api/reservations`,
    body: JSON.stringify({ roomId: fixtures.roomId, startTime }),
    params: {
      headers: {
        Cookie: cookie,
        Origin: fixtures.origin,
        "Content-Type": "application/json",
      },
      ...(responseCallback && { responseCallback }),
    },
  };
}

function mixed(cookie) {
  const seconds = (Date.now() - execution.scenario.startTime) / 1000;
  let phase = "charge";
  if (testCase === "PT-09") {
    phase = seconds < 5 ? "initial" : seconds < 17 ? "pic" : "retour";
  } else if (testCase === "PT-10") {
    phase = seconds < 60 ? "initial" : seconds < 240 ? "stabilise" : "fin";
  }

  get(catalogPath, cookie, phase);
  get(roomPath, cookie, phase);
  get(historyPath, cookie, phase);
  sleep(1);
}

export default function () {
  const cookie =
    fixtures.cookies[(execution.vu.idInTest - 1) % fixtures.cookies.length];

  switch (testCase) {
    case "PT-01":
      get(catalogPath, cookie, "mesure", (body) =>
        body.rooms.some((room) => room.id === fixtures.roomId),
      );
      break;
    case "PT-02": {
      const response = http.post(
        `${fixtures.url}/api/auth/login`,
        JSON.stringify(fixtures.credentials),
        {
          headers: {
            Origin: fixtures.origin,
            "Content-Type": "application/json",
          },
        },
      );
      check(response, {
        "Connexion et cookie de session": (res) =>
          res.status === 200 && Boolean(res.headers["Set-Cookie"]),
      });
      break;
    }
    case "PT-03":
      get(roomPath, cookie, "mesure", (body) => body.slots.length === 10);
      break;
    case "PT-04": {
      const start = fixtures.bookingSlots[execution.scenario.iterationInTest];
      const request = bookingRequest(cookie, start);
      const response = http.post(request.url, request.body, request.params);
      check(response, {
        "Créneau libre confirmé": (res) =>
          res.status === 201 && res.json("startTime") === start,
      });
      break;
    }
    case "PT-05":
      get(
        historyPath,
        fixtures.cookies[1],
        "mesure",
        (body) => body.past.length === fixtures.historyCount,
      );
      break;
    case "PT-08": {
      const responses = http.batch([
        bookingRequest(fixtures.cookies[0], fixtures.raceSlot, expectedRace),
        bookingRequest(fixtures.cookies[1], fixtures.raceSlot, expectedRace),
      ]);
      check(responses.map((response) => response.status).sort(), {
        "Une confirmation et un conflit": (statuses) =>
          statuses[0] === 201 && statuses[1] === 409,
      });
      break;
    }
    default:
      mixed(cookie);
  }
}

export function handleSummary(data) {
  return { [__ENV.EASYBOOKING_PERF_SUMMARY]: JSON.stringify(data, null, 2) };
}
