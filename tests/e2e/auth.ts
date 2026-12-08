export function registerAccount(username = "Camille") {
  const account = {
    username,
    email: `cypress-session-${Date.now()}-${Cypress._.random(10000)}@example.com`,
    password: "porte fenêtre jardin",
  };

  cy.request({
    method: "POST",
    url: "/api/auth/register",
    headers: { Origin: Cypress.config("baseUrl") ?? "" },
    body: account,
    log: false,
  })
    .its("status")
    .should("eq", 201);

  return account;
}

export function loginThroughApi(email: string, password: string) {
  cy.request({
    method: "POST",
    url: "/api/auth/login",
    headers: { Origin: Cypress.config("baseUrl") ?? "" },
    body: { email, password },
    log: false,
  })
    .its("status")
    .should("eq", 200);
}
