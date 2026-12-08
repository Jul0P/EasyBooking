import { registrationSchema } from "@easybooking/shared";

const validRegistration = {
  username: "Camille",
  email: "camille@example.com",
  password: "porte fenêtre jardin",
};

describe("Validation de l’inscription", () => {
  test.each<[string, Partial<typeof validRegistration>, boolean]>([
    ["UT-01 accepte une adresse e-mail valide", {}, true],
    ["UT-02 refuse une adresse e-mail invalide", { email: "camille" }, false],
    ["UT-03 refuse 14 caractères", { password: "a".repeat(14) }, false],
    ["UT-04 accepte 15 caractères", { password: "a".repeat(15) }, true],
    ["UT-05 accepte 16 caractères", { password: "a".repeat(16) }, true],
    ["UT-06 refuse un nom d’utilisateur vide", { username: "   " }, false],
  ])("%s", (_name, fields, expected) => {
    expect(
      registrationSchema.safeParse({ ...validRegistration, ...fields }).success,
    ).toBe(expected);
  });
});
