it("E2E-01 crée un compte depuis l’interface et affiche la confirmation", () => {
  cy.visit("/inscription");
  cy.get("#username").type("Camille");
  cy.get("#email").type(`cypress-${Date.now()}@example.com`);
  cy.get("#password").type("porte fenêtre jardin", { log: false });
  cy.contains("button", "S’inscrire").click();
  cy.get('[role="status"]').should("have.text", "Votre compte a été créé.");
});
