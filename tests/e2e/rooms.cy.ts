import { bookingDate, type Room } from "@easybooking/shared";
import { loginThroughApi, registerAccount } from "./auth";

let occupiedRoomId: number | undefined;

afterEach(() => {
  if (occupiedRoomId !== undefined) {
    cy.task("deleteOccupiedRoom", occupiedRoomId);
    occupiedRoomId = undefined;
  }
});

it("E2E-04 affiche les cartes avec leur nom, leur capacité et leur disponibilité", () => {
  const account = registerAccount();
  const date = bookingDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
  loginThroughApi(account.email, account.password);

  cy.visit(`/chambres?date=${date}`);
  cy.contains("li", "Chambre 01").within(() => {
    cy.contains("Capacité de 2 personnes").should("be.visible");
    cy.contains("10 créneaux libres").should("be.visible");
  });
  cy.contains("li", "Chambre 02")
    .contains("Capacité de 3 personnes")
    .should("be.visible");
});

it("E2E-05 bloque le créneau occupé et permet de choisir le suivant", () => {
  const account = registerAccount();
  const date = bookingDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
  const nextDate = bookingDate(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000));
  loginThroughApi(account.email, account.password);

  cy.task<Room>("seedOccupiedRoom", { email: account.email, date }).then(
    (room) => {
      occupiedRoomId = room.id;
      cy.visit(`/chambres?date=${date}`);
      cy.contains("li", room.name).within(() => {
        cy.contains("9 créneaux libres").should("be.visible");
        cy.contains("a", "Voir les créneaux").click();
      });

      cy.get("#booking-date").should("have.value", date);
      cy.contains("button", /^10:00–11:00/)
        .should("be.disabled")
        .and("contain.text", "Occupé");
      cy.contains("button", /^11:00–12:00/)
        .should("be.enabled")
        .click()
        .should("have.attr", "aria-pressed", "true");

      cy.get("#booking-date").should("be.enabled").type(nextDate);
      cy.contains("button", /^10:00–11:00/)
        .should("be.enabled")
        .and("contain.text", "Libre");
    },
  );
});

it("E2E-06 récapitule la date et l’heure choisies, puis confirme la réservation", () => {
  const account = registerAccount();
  const startDate = bookingDate(new Date(Date.now() + 1 * 24 * 60 * 60 * 1000));
  const date = bookingDate(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000));
  loginThroughApi(account.email, account.password);

  cy.task<Room>("seedOccupiedRoom", { email: account.email, date }).then(
    (room) => {
      occupiedRoomId = room.id;
      cy.visit(`/chambres?date=${startDate}`);
      cy.intercept(
        "GET",
        `/api/rooms/${room.id}/availability?date=${startDate}`,
      ).as("initialAvailability");
      cy.intercept("GET", `/api/rooms/${room.id}/availability?date=${date}`).as(
        "chosenAvailability",
      );
      cy.contains("li", room.name).contains("a", "Voir les créneaux").click();
      cy.wait("@initialAvailability")
        .its("response.statusCode")
        .should("eq", 200);
      cy.get("#booking-date").should("have.value", startDate);
      cy.get("#booking-date").should("be.enabled").type(date);
      cy.wait("@chosenAvailability")
        .its("response.statusCode")
        .should("eq", 200);
      cy.get("#booking-date").should("have.value", date);
      cy.contains("button", /^11:00–12:00/).click();

      cy.get('section[aria-labelledby="reservation-summary"]').within(() => {
        cy.contains(room.name).should("be.visible");
        cy.get("time").should("have.attr", "datetime", date);
        cy.contains("11:00–12:00").should("be.visible");
      });

      cy.intercept("POST", "/api/reservations").as("confirmation");
      cy.contains("button", "Confirmer la réservation").click();
      cy.wait("@confirmation").its("response.statusCode").should("eq", 201);
      cy.contains('[role="status"]', "Réservation confirmée.").should(
        "be.visible",
      );
      cy.contains("button", /^11:00–12:00/)
        .should("be.disabled")
        .and("contain.text", "Occupé");

      cy.contains("a", "Toutes les chambres").click();
      cy.contains("li", room.name).should("contain.text", "8 créneaux libres");
    },
  );
});
