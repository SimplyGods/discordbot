import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  TextChannel
} from "discord.js";
import { env } from "../utils/env.js";
import { closeTicket, createTicketChannel, deleteTicket, reopenTicket } from "../tickets/service.js";

const ticketCooldown = new Map<string, number>();
const TICKET_COOLDOWN_MS = 15_000;

export const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Bot conectat ca ${readyClient.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === "ticket") {
      const lastAt = ticketCooldown.get(interaction.user.id) ?? 0;
      if (Date.now() - lastAt < TICKET_COOLDOWN_MS) {
        await interaction.reply({ content: "Asteapta cateva secunde inainte sa mai creezi un ticket.", ephemeral: true });
        return;
      }

      const subject = interaction.options.getString("subiect", true);
      await createTicketChannel(interaction.guild, interaction.user, subject);
      ticketCooldown.set(interaction.user.id, Date.now());
      await interaction.reply({ content: "Ticket creat.", ephemeral: true });
      return;
    }

    if (interaction.commandName === "close-ticket") {
      await closeTicket(interaction.channel as TextChannel, interaction.user.id);
      await interaction.reply({ content: "Ticket inchis.", ephemeral: true });
      return;
    }

    if (interaction.commandName === "reopen-ticket") {
      await reopenTicket(interaction.channelId);
      await interaction.reply({ content: "Ticket redeschis.", ephemeral: true });
      return;
    }

    if (interaction.commandName === "delete-ticket") {
      await deleteTicket(interaction.channel as TextChannel, interaction.user.id);
    }
  }

  if (interaction.isButton() && interaction.customId === "open-ticket") {
    const lastAt = ticketCooldown.get(interaction.user.id) ?? 0;
    if (Date.now() - lastAt < TICKET_COOLDOWN_MS) {
      await interaction.reply({ content: "Asteapta putin inainte de alt ticket.", ephemeral: true });
      return;
    }

    await createTicketChannel(interaction.guild, interaction.user, "Request from panel");
    ticketCooldown.set(interaction.user.id, Date.now());
    await interaction.reply({ content: "Ticket creat din panel.", ephemeral: true });
  }
});

export async function postTicketPanel(channel: TextChannel) {
  const embed = new EmbedBuilder().setTitle("Support panel").setDescription("Apasa pentru a deschide un ticket");
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("open-ticket").setLabel("Open Ticket").setStyle(ButtonStyle.Primary)
  );
  await channel.send({ embeds: [embed], components: [row] });
}

export async function startBot() {
  await client.login(env.DISCORD_TOKEN);
}
