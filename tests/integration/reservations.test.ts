import { randomUUID } from "node:crypto";
import {
  bookingDate,
  type ReservationHistory,
  type Room,
  type RoomDay,
} from "@easybooking/shared";
import request from "supertest";
import { createApp } from "../../apps/api/src/app";
import { createPool } from "../../apps/api/src/database/pool";
import {
  connectTestAccount,
  removeTestAccount,
  testAppOptions,
} from "../support/auth";
import { insertOccupiedRoom, removeOccupiedRoom } from "../support/rooms";

const pool = createPool("test");
const app = createApp(pool, testAppOptions);
const firstClient = request.agent(app);
const secondClient = request.agent(app);
const firstEmail = `reserve-${randomUUID()}@example.com`;
const secondEmail = `reserve-${randomUUID()}@example.com`;
const date = bookingDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
const pastDate = bookingDate(new Date(Date.now() - 2 * 24 * 60 * 60 * 1000));

let room: Room;
let pastRoom: Room;
let day: RoomDay;
let firstAccountId: number;
let secondAccountId: number;

beforeAll(async () => {
  [firstAccountId, secondAccountId] = await Promise.all([
    connectTestAccount(firstClient, firstEmail),
    connectTestAccount(secondClient, secondEmail),
  ]);

  room = await insertOccupiedRoom(pool, firstEmail, date);
  pastRoom = await insertOccupiedRoom(pool, firstEmail, pastDate);
  const response = await firstClient
    .get(`/api/rooms/${room.id}/availability`)
    .query({ date })
    .expect(200);
  day = response.body;
});

afterAll(async () => {
  try {
    if (room) await removeOccupiedRoom(pool, room.id);
    if (pastRoom) await removeOccupiedRoom(pool, pastRoom.id);
    await removeTestAccount(pool, firstEmail);
    await removeTestAccount(pool, secondEmail);
  } finally {
    await pool.end();
  }
});

function confirm(client: typeof firstClient, startTime: string) {
  return client
    .post("/api/reservations")
    .set("Origin", testAppOptions.origin)
    .send({ roomId: room.id, startTime });
}

async function savedReservations(startTime: string) {
  const { rows } = await pool.query<{ id: number; userId: number }>(
    'SELECT id, user_id AS "userId" FROM reservations WHERE room_id = $1 AND start_time = $2',
    [room.id, startTime],
  );
  return rows;
}

test("IT-06 enregistre la réservation au nom du compte connecté et met à jour la disponibilité", async () => {
  const { startTime } = day.slots[3];
  const { body } = await confirm(firstClient, startTime).expect(201);

  expect(body).toEqual({ id: expect.any(Number), roomId: room.id, startTime });
  expect(await savedReservations(startTime)).toEqual([
    { id: body.id, userId: firstAccountId },
  ]);

  const response = await firstClient
    .get(`/api/rooms/${room.id}/availability`)
    .query({ date })
    .expect(200);
  expect((response.body as RoomDay).slots[3].status).toBe("reserved");
  expect((response.body as RoomDay).slots[4].status).toBe("available");
});

test("IT-07 refuse une deuxième confirmation du même créneau", async () => {
  const { startTime } = day.slots[5];
  const { body } = await confirm(firstClient, startTime).expect(201);

  await confirm(secondClient, startTime).expect(409, {
    message: "Ce créneau est déjà réservé. Choisissez un autre créneau.",
  });
  expect(await savedReservations(startTime)).toEqual([
    { id: body.id, userId: firstAccountId },
  ]);
});

test("IT-08 enregistre une seule réservation pour deux confirmations simultanées", async () => {
  const { startTime } = day.slots[6];
  const [first, second] = await Promise.all([
    confirm(firstClient, startTime),
    confirm(secondClient, startTime),
  ]);

  expect([first.status, second.status].sort()).toEqual([201, 409]);
  const winner = first.status === 201 ? first : second;
  const userId = first.status === 201 ? firstAccountId : secondAccountId;
  expect(await savedReservations(startTime)).toEqual([
    { id: winner.body.id, userId },
  ]);
});

test("IT-09 retourne les réservations passées et à venir avec les détails du créneau", async () => {
  const { body } = await firstClient.get("/api/reservations/me").expect(200);
  const history: ReservationHistory = body;

  expect(history.upcoming[0]).toMatchObject({
    roomId: room.id,
    roomName: room.name,
    startTime: day.slots[2].startTime,
    endTime: day.slots[2].endTime,
  });
  expect(history.past).toEqual([
    expect.objectContaining({ roomId: pastRoom.id, roomName: pastRoom.name }),
  ]);
  expect(bookingDate(new Date(history.past[0].startTime))).toBe(pastDate);
  expect(
    Date.parse(history.past[0].endTime) - Date.parse(history.past[0].startTime),
  ).toBe(60 * 60 * 1000);
});

test("IT-10 refuse la confirmation d’un créneau passé sans écrire en base", async () => {
  const { body } = await firstClient
    .get(`/api/rooms/${room.id}/availability`)
    .query({ date: pastDate })
    .expect(200);
  const { startTime, status } = (body as RoomDay).slots[7];
  expect(status).toBe("past");

  await confirm(firstClient, startTime).expect(400, {
    message: "Ce créneau est déjà passé.",
  });
  expect(await savedReservations(startTime)).toEqual([]);
});
