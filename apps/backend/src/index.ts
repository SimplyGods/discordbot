import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import prismaPlugin from "./plugins/prisma.js";
import authPlugin from "./plugins/auth.js";
import { healthRoutes } from "./routes/health.js";
import { guildRoutes } from "./routes/guilds.js";
import { env } from "./utils/env.js";
import { startBot } from "./bot/client.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: [env.FRONTEND_ORIGIN], credentials: true });
  await app.register(rateLimit, { max: 120, timeWindow: "1 minute" });
  await app.register(prismaPlugin);
  await app.register(authPlugin);

  await app.register(healthRoutes, { prefix: "/api" });
  await app.register(guildRoutes, { prefix: "/api" });

  app.post("/api/auth/discord", async (request: any, reply) => {
    const { discordId, username } = request.body as { discordId: string; username: string };

    const user = await app.prisma.user.upsert({
      where: { id: discordId },
      update: { username },
      create: { id: discordId, username }
    });

    const token = app.jwt.sign({ sub: user.id, username: user.username }, { expiresIn: "12h" });
    reply.setCookie("session", token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: env.NODE_ENV === "production"
    });

    return { user };
  });

  return app;
}

async function boot() {
  const app = await buildApp();
  await app.listen({ port: env.PORT, host: "0.0.0.0" });
  await startBot();
}

if (process.env.NODE_ENV !== "test") {
  boot();
}
