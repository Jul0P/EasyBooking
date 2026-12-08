import type { PublicUser, Registration } from "@easybooking/shared";
import { hash } from "@node-rs/argon2";
import { DatabaseError, type Pool } from "pg";

export async function registerUser(
  pool: Pool,
  registration: Registration,
): Promise<PublicUser | null> {
  const passwordHash = await hash(registration.password, {
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });

  try {
    const { rows } = await pool.query<PublicUser>(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email`,
      [registration.username, registration.email, passwordHash],
    );

    return rows[0];
  } catch (error) {
    if (
      error instanceof DatabaseError &&
      error.code === "23505" &&
      error.constraint === "users_email_key"
    ) {
      return null;
    }

    throw error;
  }
}
