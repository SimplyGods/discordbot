import { SlashCommandBuilder } from "discord.js";

export const commands = [
  new SlashCommandBuilder().setName("ticket").setDescription("Creeaza un ticket").addStringOption((opt) =>
    opt.setName("subiect").setDescription("Subiect ticket").setRequired(true)
  ),
  new SlashCommandBuilder().setName("close-ticket").setDescription("Inchide ticketul curent"),
  new SlashCommandBuilder().setName("reopen-ticket").setDescription("Redeschide ticketul"),
  new SlashCommandBuilder().setName("delete-ticket").setDescription("Marcheaza ticketul drept sters si sterge canalul")
].map((command) => command.toJSON());
