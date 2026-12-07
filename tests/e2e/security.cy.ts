import { loginThroughApi, registerAccount } from "./auth";

it("ST-05 affiche le balisage d’un nom d’utilisateur comme du texte", () => {
  const username = "<strong>Camille</strong>";
  const account = registerAccount(username);
  loginThroughApi(account.email, account.password);
  cy.visit("/chambres");

  cy.contains("p", `Connecté en tant que ${username}`)
    .should("have.text", `Connecté en tant que ${username}`)
    .find("strong")
    .should("not.exist");
});
