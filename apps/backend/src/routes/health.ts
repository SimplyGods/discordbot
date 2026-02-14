import { FastifyPluginAsync } from "fastify";

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/health", async () => ({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  }));

  fastify.get("/status", async () => {
    const openTickets = await fastify.prisma.ticket.count({ where: { status: "OPEN" } });
    return {
      app: "discord-ticket-suite",
      openTickets,
      database: "connected"
    };
  });
};
