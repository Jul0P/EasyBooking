import {
  type AccountReservation,
  type ReservationHistory,
  SLOT_DURATION_MS,
} from "@easybooking/shared";
import type { Pool } from "pg";

type HistoryRow = Omit<AccountReservation, "startTime" | "endTime"> & {
  start: Date;
  upcoming: boolean;
};

export async function readReservationHistory(pool: Pool, userId: number) {
  const { rows } = await pool.query<HistoryRow>(
    `SELECT reservations.id, rooms.id AS "roomId", rooms.name AS "roomName",
            reservations.start_time AS start, reservations.start_time > statement_timestamp() AS upcoming
     FROM reservations JOIN rooms ON rooms.id = reservations.room_id
     WHERE reservations.user_id = $1
     ORDER BY reservations.start_time, reservations.id`,
    [userId],
  );

  const history: ReservationHistory = { upcoming: [], past: [] };

  for (const { start, upcoming, ...reservation } of rows) {
    history[upcoming ? "upcoming" : "past"].push({
      ...reservation,
      startTime: start.toISOString(),
      endTime: new Date(start.getTime() + SLOT_DURATION_MS).toISOString(),
    });
  }

  history.past.reverse();
  return history;
}
