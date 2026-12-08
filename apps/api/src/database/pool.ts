import { Pool } from "pg";

export function createPool(environment: "dev" | "test") {
  const variable =
    environment === "test" ? "DATABASE_TEST_URL" : "DATABASE_URL";
  const connectionString = process.env[variable];

  if (!connectionString) {
    throw new Error(`Configurez ${variable} dans le fichier .env.`);
  }

  if (environment === "test" && connectionString === process.env.DATABASE_URL) {
    throw new Error("Configurez une base distincte pour les tests.");
  }

  return new Pool({ connectionString });
}
