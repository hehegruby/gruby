<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <title>Dashboard Bota</title>
</head>
<body>
  <h1>Witaj, <%= user.username %>#<%= user.discriminator %>!</h1>

  <h2>Ustawienia Auto-Mod:</h2>
  <table border="1">
    <tr>
      <th>Guild ID</th>
      <th>Banned Words</th>
      <th>Spam Timeout (ms)</th>
    </tr>
    <% settings.forEach(setting => { %>
      <tr>
        <td><%= setting.guild_id %></td>
        <td><%= setting.banned_words %></td>
        <td><%= setting.spam_timeout %></td>
      </tr>
    <% }) %>
  </table>

  <h3>Edytuj ustawienia:</h3>
  <form action="/update-settings" method="POST">
    <input type="text" name="guild_id" placeholder="Guild ID" required><br>
    <input type="text" name="banned_words" placeholder="Zakazane słowa (oddziel przecinkami)"><br>
    <input type="number" name="spam_timeout" placeholder="Spam timeout w ms"><br>
    <button type="submit">Zapisz</button>
  </form>

  <a href="/logout">Wyloguj się</a>
</body>
</html>
