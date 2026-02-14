import { FastifyPluginAsync } from "fastify";
import { z } from "zod";

const guildSettingsSchema = z.object({
  name: z.string().min(1),
  ticketCategoryId: z.string().optional(),
  logChannelId: z.string().optional(),
  welcomeMessage: z.string().optional(),
  staffRoles: z.array(z.string()).default([])
});

export const guildRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/guilds/:guildId", { preHandler: [fastify.authenticate] }, async (request: any) => {
    const { guildId } = request.params;
    return fastify.prisma.guild.findUnique({
      where: { id: guildId },
      include: { staffRoles: true }
    });
  });

  fastify.put("/guilds/:guildId", { preHandler: [fastify.authenticate] }, async (request: any) => {
    const { guildId } = request.params;
    const body = guildSettingsSchema.parse(request.body);

    return fastify.prisma.guild.upsert({
      where: { id: guildId },
      create: {
        id: guildId,
        name: body.name,
        ticketCategoryId: body.ticketCategoryId,
        logChannelId: body.logChannelId,
        welcomeMessage: body.welcomeMessage,
        staffRoles: { create: body.staffRoles.map((roleId) => ({ roleId })) }
      },
      update: {
        name: body.name,
        ticketCategoryId: body.ticketCategoryId,
        logChannelId: body.logChannelId,
        welcomeMessage: body.welcomeMessage,
        staffRoles: {
          deleteMany: {},
          create: body.staffRoles.map((roleId) => ({ roleId }))
        }
      },
      include: { staffRoles: true }
    });
  });

  fastify.get("/guilds/:guildId/tickets", { preHandler: [fastify.authenticate] }, async (request: any) => {
    const { guildId } = request.params;
    return fastify.prisma.ticket.findMany({
      where: { guildId },
      include: { transcript: true },
      orderBy: { createdAt: "desc" }
    });
  });

  fastify.get("/guilds/:guildId/logs", { preHandler: [fastify.authenticate] }, async (request: any) => {
    const { guildId } = request.params;
    return fastify.prisma.log.findMany({
      where: { guildId },
      orderBy: { createdAt: "desc" },
      take: 200
    });
  });

  fastify.get("/guilds/:guildId/transcripts", { preHandler: [fastify.authenticate] }, async (request: any) => {
    const { guildId } = request.params;
    return fastify.prisma.transcript.findMany({
      where: { ticket: { guildId } },
      orderBy: { createdAt: "desc" }
    });
  });
};
