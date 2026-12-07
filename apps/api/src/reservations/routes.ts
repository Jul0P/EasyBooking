import {
  type Reservation,
  type ReservationHistory,
  reservationRequestSchema,
} from "@easybooking/shared";
import { type Response, Router } from "express";
import type { Pool } from "pg";
import { requireSession } from "../auth/session";
import {
  insertReservation,
  pastSlotMessage,
  reservationStartError,
} from "./booking";
import { readReservationHistory } from "./history";

type AccountResponse<Data> = Response<
  Data | { message: string },
  { userId: number }
>;

export function createReservationsRouter(pool: Pool) {
  const router = Router();
  router.use(requireSession);

  router.post("/", async (request, response: AccountResponse<Reservation>) => {
    const result = reservationRequestSchema.safeParse(request.body);
    if (!result.success) {
      response
        .status(400)
        .json({ message: "Choisissez une chambre et un créneau valides." });
      return;
    }

    const error = reservationStartError(
      new Date(result.data.startTime),
      new Date(),
    );
    if (error) {
      response.status(400).json({ message: error });
      return;
    }

    const attempt = await insertReservation(
      pool,
      response.locals.userId,
      result.data,
    );
    if (!attempt) {
      response.status(404).json({ message: "Chambre introuvable." });
      return;
    }

    if (!attempt.future) {
      response.status(400).json({ message: pastSlotMessage });
      return;
    }

    if (attempt.id === null) {
      response.status(409).json({
        message: "Ce créneau est déjà réservé. Choisissez un autre créneau.",
      });
      return;
    }

    response.status(201).json({ id: attempt.id, ...result.data });
  });

  router.get(
    "/me",
    async (_request, response: AccountResponse<ReservationHistory>) => {
      response.json(await readReservationHistory(pool, response.locals.userId));
    },
  );

  return router;
}
