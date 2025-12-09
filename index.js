import {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder
} from "discord.js";
import dotenv from "dotenv";
import sqlite3 from "sqlite3";
import guildMemberAdd from "./events/guildMemberAdd.js"; // Twój plik eventu
import "./dashboard/dashboard.js"; // Uruchamia serwer dashboardu

dotenv.config();

// ----------------- KONFIGURACJA BOTA -----------------
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction]
});

// Baza danych
const db = new sqlite3.Database("botdata.db", err => { if (err) console.error(err); });

// Tworzenie tabel
db.run(`CREATE TABLE IF NOT EXISTS selfroles (id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT, role_name TEXT, unique_id TEXT)`);
db.run(`CREATE TABLE IF NOT EXISTS reaction_roles (id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT, message_id TEXT, role_id TEXT, emoji TEXT)`);
db.run(`CREATE TABLE IF NOT EXISTS automod_settings (id INTEGER PRIMARY KEY AUTOINCREMENT, guild_id TEXT, banned_words TEXT, spam_timeout INTEGER)`);

// ----------------- AUTO-MOD -----------------
const userMessages = new Map();
const linkRegex = /(https?:\/\/[^\s]+)/g;

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  // Ignorowanie administratorów
  if (message.member.permissions.has("Administrator")) return;

  // Pobieranie ustawień automodu z bazy
  db.get(`SELECT * FROM automod_settings WHERE guild_id = ?`, [message.guild.id], (err, row) => {
    if (err) console.error(err);

    const bannedWords = row?.banned_words ? row.banned_words.split(",") : [];
    const spamTimeout = row?.spam_timeout || 5000;

    const now = Date.now();
    const lastMessage = userMessages.get(message.author.id);

    // --- Anti-spam ---
    if (lastMessage && now - lastMessage < spamTimeout) {
      message.delete().catch(() => {});
      return;
    }
    userMessages.set(message.author.id, now);

    // --- Blokowanie linków ---
    if (linkRegex.test(message.content)) {
      message.delete().catch(() => {});
      return;
    }

    // --- Filtr wulgaryzmów ---
    const lowerContent = message.content.toLowerCase();
    for (const word of bannedWords) {
      if (lowerContent.includes(word)) {
        message.delete().catch(() => {});
        return;
      }
    }
  });
});
// ----------------- KONIEC AUTO-MOD -----------------

// ----------------- REACTION ROLES -----------------
client.on("messageReactionAdd", async (reaction, user) => {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch();

  db.get(`SELECT role_id FROM reaction_roles WHERE guild_id = ? AND message_id = ? AND emoji = ?`, [
    reaction.message.guild.id, reaction.message.id, reaction.emoji.name
  ], async (err, row) => {
    if (row) {
      const member = await reaction.message.guild.members.fetch(user.id);
      member.roles.add(row.role_id).catch(console.error);
    }
  });
});

client.on("messageReactionRemove", async (reaction, user) => {
  if (user.bot) return;
  if (reaction.partial) await reaction.fetch();

  db.get(`SELECT role_id FROM reaction_roles WHERE guild_id = ? AND message_id = ? AND emoji = ?`, [
    reaction.message.guild.id, reaction.message.id, reaction.emoji.name
  ], async (err, row) => {
    if (row) {
      const member = await reaction.message.guild.members.fetch(user.id);
      member.roles.remove(row.role_id).catch(console.error);
    }
  });
});
// ----------------- KONIEC REACTION ROLES -----------------

// ----------------- GUILDMEMBER ADD -----------------
client.on("guildMemberAdd", (member) => {
  guildMemberAdd.execute(member);
});
// ----------------- KONIEC GUILDMEMBER ADD -----------------

// ----------------- READY -----------------
client.once("ready", async () => {
  console.log(`${client.user.tag} online!`);

  // Powitalna wiadomość reaction role
  const channelId = "1447729602373091333"; // kanał powitalny
  const channel = await client.channels.fetch(channelId);
  if (!channel) return console.log("Kanał powitalny nie znaleziony.");

  const welcomeEmbed = new EmbedBuilder()
    .setTitle("Witamy na serwerze Alutki! 🌸")
    .setDescription("Dziękujemy za dołączenie na serwer.\n")
    .setColor(0x00ff00)
    .setFooter({ text: "Kliknij reakcję ✅, aby otrzymać rolę użytkownika" });

  const sentMessage = await channel.send({ embeds: [welcomeEmbed] });
  const emoji = "✅";
  await sentMessage.react(emoji);

  const roleId = "1447729601504612457";
  db.run(
    `INSERT INTO reaction_roles (guild_id, message_id, role_id, emoji) VALUES (?, ?, ?, ?)`,
    [sentMessage.guild.id, sentMessage.id, roleId, emoji],
    err => { if (err) console.error(err); else console.log("Reaction role zapisany w bazie!"); }
  );
});
// ----------------- KONIEC READY -----------------

client.login(process.env.DISCORD_TOKEN);
