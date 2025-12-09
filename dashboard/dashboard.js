import express from "express";
import session from "express-session";
import passport from "passport";
import { Strategy as DiscordStrategy } from "passport-discord";
import dotenv from "dotenv";
import sqlite3 from "sqlite3";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ----------------- Baza danych -----------------
const db = new sqlite3.Database("../botdata.db", err => {
  if (err) console.error("Błąd bazy:", err);
});

// Tworzenie tabeli automod_settings jeśli nie istnieje
db.run(`CREATE TABLE IF NOT EXISTS automod_settings (
  guild_id TEXT PRIMARY KEY,
  banned_words TEXT,
  spam_timeout INTEGER
)`);

// ----------------- Express -----------------
const app = express();
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

// ----------------- Express-session -----------------
app.use(session({
  secret: "supersecretkey",
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));

// ----------------- Passport -----------------
app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

passport.use(new DiscordStrategy({
  clientID: process.env.DISCORD_CLIENT_ID,
  clientSecret: process.env.DISCORD_CLIENT_SECRET,
  callbackURL: process.env.DISCORD_CALLBACK_URL,
  scope: ["identify", "guilds"]
}, (accessToken, refreshToken, profile, done) => {
  process.nextTick(() => done(null, profile));
}));

// ----------------- Middleware do ochrony routów -----------------
function checkAuth(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.redirect("/login");
}

// ----------------- Routes -----------------
app.get("/", (req, res) => {
  res.send('Strona główna dashboardu. <a href="/login">Zaloguj się przez Discord</a>');
});

app.get("/login", passport.authenticate("discord"));

app.get("/callback",
  passport.authenticate("discord", { failureRedirect: "/" }),
  (req, res) => res.redirect("/dashboard")
);

app.get("/logout", (req, res) => {
  req.logout(() => {});
  res.redirect("/");
});

// Dashboard – ustawienia AutoMod
app.get("/dashboard", checkAuth, (req, res) => {
  db.all("SELECT * FROM automod_settings", (err, rows) => {
    if (err) {
      console.error(err);
      rows = [];
    }
    res.render("dashboard", { user: req.user, settings: rows || [] });
  });
});

// Formularz do zmiany bannedWords i spamTimeout
app.post("/update-settings", checkAuth, (req, res) => {
  const { guild_id, banned_words, spam_timeout } = req.body;
  db.run(`
    INSERT INTO automod_settings (guild_id, banned_words, spam_timeout)
    VALUES (?, ?, ?)
    ON CONFLICT(guild_id) DO UPDATE SET banned_words=excluded.banned_words, spam_timeout=excluded.spam_timeout
  `, [guild_id, banned_words, spam_timeout], (err) => {
    if (err) console.error(err);
    res.redirect("/dashboard");
  });
});

// ----------------- Uruchomienie serwera -----------------
const PORT = 3000;
app.listen(PORT, () => console.log(`Dashboard działa na http://localhost:${PORT}`));
