import { type AccountReservation, bookingDate } from "@easybooking/shared";
import { useQuery } from "@tanstack/react-query";
import { formatBookingDate, formatSlot } from "../../lib/booking-format";
import { getReservationHistory } from "./api";

type ReservationListProps = {
  id: string;
  title: string;
  items: AccountReservation[];
  emptyText: string;
};

function ReservationList({
  id,
  title,
  items,
  emptyText,
}: ReservationListProps) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-3 text-lg font-semibold text-slate-900">
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-600">{emptyText}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((reservation) => (
            <li
              key={reservation.id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <h3 className="font-semibold text-slate-900">
                {reservation.roomName}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                <time dateTime={bookingDate(new Date(reservation.startTime))}>
                  {formatBookingDate(reservation.startTime)}
                </time>
                {" · "}
                {formatSlot(reservation)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ReservationsPage({ userId }: { userId: number }) {
  const history = useQuery({
    queryKey: ["reservations", userId],
    queryFn: getReservationHistory,
  });

  return (
    <div className="space-y-7">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
        Mes réservations
      </h1>
      {history.isPending && (
        <p role="status" className="text-slate-600">
          Chargement des réservations…
        </p>
      )}
      {history.error && (
        <p role="alert" className="text-red-700">
          {history.error.message}
        </p>
      )}
      {history.data && (
        <>
          <ReservationList
            id="upcoming-reservations"
            title="À venir"
            items={history.data.upcoming}
            emptyText="Aucune réservation à venir."
          />
          <ReservationList
            id="past-reservations"
            title="Passées"
            items={history.data.past}
            emptyText="Aucune réservation passée."
          />
        </>
      )}
    </div>
  );
}
