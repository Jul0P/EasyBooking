import type { Room, RoomSlot } from "@easybooking/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { formatSlot } from "../../lib/booking-format";
import { getRoom, getRoomDay } from "./api";
import { BookingDateInput } from "./booking-date-input";

const slotLabel: Record<RoomSlot["status"], string> = {
  available: "Libre",
  reserved: "Occupé",
  past: "Passé",
};

type AvailabilityPageProps = {
  roomId: string;
  date: string;
  onDateChange: (date: string) => void;
};

function RoomSchedule({
  room,
  date,
  slots,
  onDateChange,
}: {
  room: Room;
  date: string;
  slots: RoomSlot[] | undefined;
  onDateChange: AvailabilityPageProps["onDateChange"];
}) {
  return (
    <>
      <h1 className="text-3xl font-semibold">{room.name}</h1>
      <BookingDateInput date={date} onChange={onDateChange} />
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {slots?.map((slot) => (
          <li key={slot.startTime} className="rounded-xl bg-white p-3">
            <p>{formatSlot(slot)}</p>
            <p>{slotLabel[slot.status]}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export function AvailabilityPage({
  roomId,
  date,
  onDateChange,
}: AvailabilityPageProps) {
  const room = useQuery({
    queryKey: ["room", roomId],
    queryFn: () => getRoom(roomId),
  });
  const day = useQuery({
    queryKey: ["room", roomId, "availability", date],
    queryFn: () => getRoomDay(roomId, date),
    enabled: room.isSuccess,
  });
  const error = room.error ?? day.error;

  return (
    <>
      <Link
        to="/chambres"
        search={{ date }}
        className="mb-5 inline-block text-sm font-medium text-indigo-700 underline"
      >
        Toutes les chambres
      </Link>
      {error && (
        <p role="alert" className="text-red-700">
          {error.message}
        </p>
      )}
      {!error && (room.isPending || day.isPending) && (
        <p role="status" className="text-slate-600">
          Chargement des créneaux…
        </p>
      )}
      {room.data && (
        <RoomSchedule
          key={roomId}
          room={room.data}
          date={date}
          slots={day.data?.slots}
          onDateChange={onDateChange}
        />
      )}
    </>
  );
}
