import type {
  Reservation,
  ReservationHistory,
  ReservationRequest,
} from "@easybooking/shared";
import { requestJson } from "../../lib/api";

export function reserveRoom(reservation: ReservationRequest) {
  return requestJson<Reservation>(
    "reservations",
    "Impossible de confirmer la réservation.",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(reservation),
    },
  );
}

export function getReservationHistory() {
  return requestJson<ReservationHistory>(
    "reservations/me",
    "Impossible de charger vos réservations.",
  );
}
