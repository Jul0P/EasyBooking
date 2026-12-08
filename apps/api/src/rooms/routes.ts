import { bookingDate, bookingDateSchema, type Room } from "@easybooking/shared";
import { type RequestHandler, Router } from "express";
import type { Pool } from "pg";
import { requireSession } from "../auth/session";
import { readRoomDays } from "./availability";

const resolveDate: RequestHandler = (request, response, next) => {
  const now = new Date();
  const date = bookingDateSchema.safeParse(
    request.query.date ?? bookingDate(now),
  );

  if (!date.success) {
    response
      .status(400)
      .json({ message: "Choisissez une date valide au format AAAA-MM-JJ." });
    return;
  }

  response.locals.date = date.data;
  response.locals.now = now;
  next();
};

export function createRoomsRouter(pool: Pool) {
  const router = Router();
  router.use(requireSession);

  router.param("roomId", (_request, response, next, value: string) => {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || id > 2_147_483_647) {
      response
        .status(400)
        .json({ message: "Identifiant de chambre invalide." });
      return;
    }

    response.locals.roomId = id;
    next();
  });

  router.get("/", resolveDate, async (_request, response) => {
    const { date, now } = response.locals;
    const days = await readRoomDays(pool, date, null, now);

    response.json({
      date,
      rooms: days.map(({ room, slots }) => ({
        ...room,
        availableSlots: slots.filter((slot) => slot.status === "available")
          .length,
      })),
    });
  });

  router.get("/:roomId", async (_request, response) => {
    const { rows } = await pool.query<Room>(
      "SELECT id, name, capacity FROM rooms WHERE id = $1",
      [response.locals.roomId],
    );

    if (!rows[0]) {
      response.status(404).json({ message: "Chambre introuvable." });
      return;
    }

    response.json(rows[0]);
  });

  router.get(
    "/:roomId/availability",
    resolveDate,
    async (_request, response) => {
      const { date, roomId, now } = response.locals;
      const [day] = await readRoomDays(pool, date, roomId, now);

      if (!day) {
        response.status(404).json({ message: "Chambre introuvable." });
        return;
      }

      response.json({ date, slots: day.slots });
    },
  );

  return router;
}
