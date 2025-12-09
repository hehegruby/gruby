// Advanced Discord Setup Bot (Poprawiona kolejność)
// Wszystko gotowe do uruchomienia w Node.js z ESM


import {
Client,
GatewayIntentBits,
Partials,
SlashCommandBuilder,
Routes,
PermissionFlagsBits,
REST,
EmbedBuilder,
ActionRowBuilder,
StringSelectMenuBuilder
} from "discord.js";
import dotenv from "dotenv";
import sqlite3 from "sqlite3";


dotenv.config();


// ------------------ DEKLARACJA KLIENTA ------------------
const client = new Client({
intents: [
GatewayIntentBits.Guilds,
GatewayIntentBits.GuildMessages,
GatewayIntentBits.GuildMembers,
GatewayIntentBits.MessageContent,
GatewayIntentBits.GuildMessageReactions
],
partials: [Partials.Channel, Partials.Message, Partials.Reaction]
});


// ------------------ BAZA DANYCH ------------------
const db = new sqlite3.Database("botdata.db", err => {
if (err) console.error(err);
});


db.run(`CREATE TABLE IF NOT EXISTS selfroles (
id INTEGER PRIMARY KEY AUTOINCREMENT,
guild_id TEXT,
role_name TEXT,
unique_id TEXT
)`);


db.run(`CREATE TABLE IF NOT EXISTS logging (
guild_id TEXT,
log_type TEXT,
channel_id TEXT
)`);


db.run(`CREATE TABLE IF NOT EXISTS automod (
guild_id TEXT,
blocked_words TEXT,
block_links INTEGER,
spam_protection INTEGER
)`);


db.run(`CREATE TABLE IF NOT EXISTS welcomes (
guild_id TEXT,
channel_id TEXT,
message TEXT
)`);


db.run(`CREATE TABLE IF NOT EXISTS goodbyes (
guild_id TEXT,
channel_id TEXT,
message TEXT
)`);


// ------------------ KOMENDY ------------------
const commands = [
new SlashCommandBuilder().setName("create_rules").setDescription("Create a rules channel with default rules."),
new SlashCommandBuilder().setName("create_selfroles").setDescription("Create the self-role menu."),
new SlashCommandBuilder().setName("add_selfrole").setDescription("Add a new self-role.").addRoleOption(o => o.setName("role").setDescription("Role").setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
new SlashCommandBuilder().setName("ban").setDescription("Ban a user.").addUserOption(o => o.setName("user").setDescription("User to ban").setRequired(true)).addStringOption(o => o.setName("reason").setDescription("Reason")).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
new SlashCommandBuilder().setName("kick").setDescription("Kick a user.").addUserOption(o => o.setName("user").setDescription("User to kick").setRequired(true)).addStringOption(o => o.setName("reason").setDescription("Reason")).setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
new SlashCommandBuilder().setName("timeout").setDescription("Timeout a user.").addUserOption(o => o.setName("user").setDescription("User to timeout").setRequired(true)).addIntegerOption(o => o.setName("minutes").setDescription("Minutes").setRequired(true)).addStringOption(o => o.setName("reason").setDescription("Reason")).setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
new SlashCommandBuilder().setName("setlog").setDescription("Set a logging channel.").addStringOption(o => o.setName("type").setDescription("Type: join, leave, message, moderation, automod").setRequired(true)).addChannelOption(o => o.setName("channel").setDescription("Channel").setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("setwelcome").setDescription("Set a welcome message.").addChannelOption(o => o.setName("channel").setDescription("Welcome channel").setRequired(true)).addStringOption(o => o.setName("message").setDescription("Welcome message").setRequired(true)),
new SlashCommandBuilder().setName("setgoodbye").setDescription("Set a goodbye message.").addChannelOption(o => o.setName("channel").setDescription("Goodbye channel").setRequired(true)).addStringOption(o => o.setName("message").setDescription("Goodbye message").setRequired(true)),
new SlashCommandBuilder().setName("automod").setDescription("Configure automod.").addStringOption(o => o.setName("blocked_words").setDescription("Comma separated words").setRequired(false)).addBooleanOption(o => o.setName("block_links").setDescription("Block links?").setRequired(false)).addBooleanOption(o => o.setName("spam_protection").setDescription("Enable anti-spam?").setRequired(false)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
];


const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);


async function registerCommands() {
await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), { body: commands.map(c => c.toJSON()) });
console.log("Commands registered.");
}


// ------------------ READY ------------------
client.once("ready", () => {
console.log(`${client.user.tag} online!`);
});


// ------------------ START ------------------
registerCommands();
client.login(process.env.DISCORD_TOKEN);