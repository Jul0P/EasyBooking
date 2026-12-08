import { existsSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "cypress";
import { createPool } from "./apps/api/src/database/pool";
import { insertOccupiedRoom, removeOccupiedRoom } from "./tests/support/rooms";

export default defineConfig({
  e2e: {
    baseUrl: "http://127.0.0.1:5174",
    specPattern: "tests/e2e/**/*.cy.ts",
    supportFile: false,
    setupNodeEvents(on, config) {
      const envPath = join(config.projectRoot, ".env");
      if (existsSync(envPath)) process.loadEnvFile(envPath);

      const createdRooms = new Set<number>();
      on("task", {
        async seedOccupiedRoom({
          email,
          date,
        }: {
          email: string;
          date: string;
        }) {
          const pool = createPool("test");
          try {
            const room = await insertOccupiedRoom(pool, email, date);
            createdRooms.add(room.id);
            return room;
          } finally {
            await pool.end();
          }
        },
        async deleteOccupiedRoom(roomId: number) {
          if (!createdRooms.has(roomId))
            throw new Error("Chambre de test non créée par cette exécution.");

          const pool = createPool("test");
          try {
            await removeOccupiedRoom(pool, roomId);
            createdRooms.delete(roomId);
            return null;
          } finally {
            await pool.end();
          }
        },
      });
    },
  },
  screenshotsFolder: "tests/e2e/screenshots",
  videosFolder: "tests/e2e/videos",
});
