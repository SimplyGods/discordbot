import { ChannelType, EmbedBuilder, PermissionFlagsBits, TextChannel } from "discord.js";
import { createTranscript } from "discord-html-transcripts";
import fs from "node:fs/promises";
import path from "node:path";
import pdf from "html-pdf-node";
import { prisma } from "../plugins/prisma.js";

export async function createTicketChannel(guild: any, user: any, topic: string) {
  const guildConfig = await prisma.guild.findUnique({ where: { id: guild.id }, include: { staffRoles: true } });
  const perms = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
    ...((guildConfig?.staffRoles || []).map((s) => ({ id: s.roleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] })))
  ];

  const channel = await guild.channels.create({
    name: `ticket-${user.username}`.slice(0, 90),
    type: ChannelType.GuildText,
    parent: guildConfig?.ticketCategoryId,
    permissionOverwrites: perms,
    topic: `Ticket owner: ${user.id}`
  });

  await prisma.user.upsert({ where: { id: user.id }, update: { username: user.username }, create: { id: user.id, username: user.username } });

  const ticket = await prisma.ticket.create({
    data: { guildId: guild.id, ownerId: user.id, channelId: channel.id, topic }
  });

  await channel.send({ embeds: [new EmbedBuilder().setTitle("Ticket creat").setDescription(`Subiect: ${topic}`)] });
  return ticket;
}

export async function closeTicket(channel: TextChannel, actorId: string) {
  const ticket = await prisma.ticket.update({ where: { channelId: channel.id }, data: { status: "CLOSED", closedAt: new Date() } });

  const transcript = await createTranscript(channel, { saveImages: true, filename: `ticket-${ticket.id}.html` });
  const transcriptDir = path.resolve("transcripts");
  await fs.mkdir(transcriptDir, { recursive: true });

  const htmlPath = path.join(transcriptDir, `ticket-${ticket.id}.html`);
  const rawHtml = Buffer.isBuffer(transcript.attachment)
    ? transcript.attachment.toString("utf8")
    : Buffer.from(transcript.attachment).toString("utf8");
  await fs.writeFile(htmlPath, rawHtml, "utf8");

  const pdfPath = path.join(transcriptDir, `ticket-${ticket.id}.pdf`);
  const pdfBuffer = await pdf.generatePdf({ content: rawHtml }, { format: "A4" });
  await fs.writeFile(pdfPath, pdfBuffer);

  await prisma.transcript.upsert({
    where: { ticketId: ticket.id },
    update: { htmlPath, pdfPath },
    create: { ticketId: ticket.id, htmlPath, pdfPath }
  });

  await prisma.log.create({
    data: {
      guildId: ticket.guildId,
      ticketId: ticket.id,
      actorId,
      action: "ticket_closed",
      payload: { channelId: channel.id }
    }
  });

  return ticket;
}

export async function reopenTicket(channelId: string) {
  return prisma.ticket.update({ where: { channelId }, data: { status: "OPEN", reopenedAt: new Date() } });
}

export async function deleteTicket(channel: TextChannel, actorId: string) {
  const ticket = await prisma.ticket.update({ where: { channelId: channel.id }, data: { status: "DELETED" } });

  await prisma.log.create({
    data: {
      guildId: ticket.guildId,
      ticketId: ticket.id,
      actorId,
      action: "ticket_deleted",
      payload: { channelId: channel.id }
    }
  });

  await channel.delete("Ticket deleted by staff command");
}
