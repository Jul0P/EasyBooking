import { bookingDate, type Room, type RoomDay } from "@easybooking/shared";
import { loginThroughApi, registerAccount } from "./auth";

let occupiedRoomId: number | undefined;

afterEach(() => {
  if (occupiedRoomId !== undefined) {
    cy.task("deleteOccupiedRoom", occupiedRoomId);
    occupiedRoomId = undefined;
  }
});

function scenarioRoom(date: string) {
  const account = registerAccount();
  loginThroughApi(account.email, account.password);

  return cy
    .task<Room>("seedOccupiedRoom", { email: account.email, date })
    .then((room) => {
      occupiedRoomId = room.id;
      return room;
    });
}

function bookingDay(daysFromToday: number) {
  return bookingDate(
    new Date(Date.now() + daysFromToday * 24 * 60 * 60 * 1000),
  );
}

it("E2E-07 affiche la réservation confirmée dans Mes réservations", () => {
  const date = bookingDay(2);

  scenarioRoom(date).then((room) => {
    cy.visit(`/chambres/${room.id}/reserver?date=${date}`);
    cy.contains("button", /^11:00–12:00/).click();
    cy.contains("button", "Confirmer la réservation").click();
    cy.contains('[role="status"]', "Réservation confirmée.").should(
      "be.visible",
    );
    cy.contains("a", "Mes réservations").click();

    cy.get('section[aria-labelledby="upcoming-reservations"]')
      .contains("li", "11:00–12:00")
      .within(() => {
        cy.contains(room.name).should("be.visible");
        cy.get("time").should("have.attr", "datetime", date);
      });
  });
});

it("E2E-08 affiche les réservations passées et à venir avec leurs détails", () => {
  const pastDate = bookingDay(-2);
  const date = bookingDay(2);

  scenarioRoom(pastDate).then((room) => {
    cy.request<RoomDay>(`/api/rooms/${room.id}/availability?date=${date}`).then(
      ({ body }) => {
        cy.request({
          method: "POST",
          url: "/api/reservations",
          headers: { Origin: Cypress.config("baseUrl") ?? "" },
          body: { roomId: room.id, startTime: body.slots[3].startTime },
        })
          .its("status")
          .should("eq", 201);
      },
    );

    cy.visit("/reservations");
    cy.get('section[aria-labelledby="upcoming-reservations"]')
      .contains("li", room.name)
      .within(() => {
        cy.get("time").should("have.attr", "datetime", date);
        cy.contains("11:00–12:00").should("be.visible");
      });
    cy.get('section[aria-labelledby="past-reservations"]')
      .contains("li", room.name)
      .within(() => {
        cy.get("time").should("have.attr", "datetime", pastDate);
        cy.contains("10:00–11:00").should("be.visible");
      });
  });
});

it("E2E-09 affiche un historique vide pour un nouveau compte", () => {
  const account = registerAccount();
  loginThroughApi(account.email, account.password);

  cy.visit("/chambres");
  cy.contains("a", "Mes réservations").click();
  cy.get('section[aria-labelledby="upcoming-reservations"]')
    .contains("Aucune réservation à venir.")
    .should("be.visible");
  cy.get('section[aria-labelledby="past-reservations"]')
    .contains("Aucune réservation passée.")
    .should("be.visible");
});
