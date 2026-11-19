import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getRooms } from "./api";
import { BookingDateInput } from "./booking-date-input";

export function RoomsPage({
  date,
  onDateChange,
}: {
  date: string;
  onDateChange: (date: string) => void;
}) {
  const catalog = useQuery({
    queryKey: ["rooms", date],
    queryFn: () => getRooms(date),
  });

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Chambres
        </h1>
        <BookingDateInput date={date} onChange={onDateChange} />
      </div>

      {catalog.isPending && (
        <p role="status" className="text-slate-600">
          Chargement des chambres…
        </p>
      )}
      {catalog.error && (
        <p role="alert" className="text-red-700">
          {catalog.error.message}
        </p>
      )}
      {catalog.data?.rooms.length === 0 && (
        <p className="text-slate-600">Aucune chambre à afficher.</p>
      )}
      {catalog.data && catalog.data.rooms.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {catalog.data.rooms.map((room) => (
            <li
              key={room.id}
              className="flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="text-lg font-semibold text-slate-900">
                {room.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Capacité de {room.capacity}{" "}
                {room.capacity === 1 ? "personne" : "personnes"}
              </p>
              <p
                className={
                  room.availableSlots > 0
                    ? "my-4 text-sm font-medium text-emerald-800"
                    : "my-4 text-sm text-slate-600"
                }
              >
                {room.availableSlots > 0
                  ? `${room.availableSlots} ${room.availableSlots === 1 ? "créneau libre" : "créneaux libres"}`
                  : "Aucun créneau libre"}
              </p>
              <Link
                to="/chambres/$roomId/reserver"
                params={{ roomId: String(room.id) }}
                search={{ date }}
                aria-label={`Voir les créneaux de ${room.name}`}
                className="mt-auto rounded-lg border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-700"
              >
                Voir les créneaux
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
