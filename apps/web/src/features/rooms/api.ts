import type { Room, RoomCatalog, RoomDay } from "@easybooking/shared";
import { requestJson } from "../../lib/api";

const loadRoomsError = "Impossible de charger les chambres.";

export function getRooms(date: string) {
  return requestJson<RoomCatalog>(
    `rooms?${new URLSearchParams({ date })}`,
    loadRoomsError,
  );
}

export function getRoom(roomId: string) {
  return requestJson<Room>(
    `rooms/${encodeURIComponent(roomId)}`,
    loadRoomsError,
  );
}

export function getRoomDay(roomId: string, date: string) {
  return requestJson<RoomDay>(
    `rooms/${encodeURIComponent(roomId)}/availability?${new URLSearchParams({ date })}`,
    loadRoomsError,
  );
}
