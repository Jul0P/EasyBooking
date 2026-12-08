import { registerAccount } from "./auth";

function submitLogin(email: string, password: string) {
  cy.visit("/connexion");
  cy.get("#email").type(email);
  cy.get("#password").type(password, { log: false });
  cy.contains("button", "Se connecter").click();
}

it("E2E-02 ouvre la page protégée et conserve la session après rechargement", () => {
  const account = registerAccount();
  submitLogin(account.email, account.password);

  cy.location("pathname").should("eq", "/chambres");
  cy.reload();
  cy.contains("h1", "Chambres").should("be.visible");
  cy.contains("Connecté en tant que Camille").should("be.visible");
});

it("E2E-03 affiche une erreur pour un mot de passe incorrect", () => {
  const account = registerAccount();
  submitLogin(account.email, "une phrase incorrecte");

  cy.get('[role="alert"]').should(
    "have.text",
    "Adresse e-mail ou mot de passe incorrect.",
  );
  cy.location("pathname").should("eq", "/connexion");
});

it("E2E-10 ferme la session et redirige une visite ultérieure de la page protégée", () => {
  const account = registerAccount();
  submitLogin(account.email, account.password);
  cy.contains("button", "Se déconnecter").click();

  cy.location("pathname").should("eq", "/connexion");
  cy.visit("/chambres");
  cy.location("pathname").should("eq", "/connexion");
  cy.contains("h1", "Se connecter").should("be.visible");
});
