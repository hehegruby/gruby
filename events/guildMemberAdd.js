import { EmbedBuilder } from "discord.js";

export default {
  name: "guildMemberAdd",
  async execute(member) {
    try {
      // Pobranie kanału powitalnego
      const channel = await member.guild.channels.fetch("1447740201601335399"); // wstaw swoje ID kanału
      if (!channel) return console.log("Nie znaleziono kanału powitalnego.");

      // Tworzymy embed powitalny
      const embed = new EmbedBuilder()
        .setTitle("ALUTKI")
        .setColor("#000000")
        .setAuthor({ name: "Witamy" })
        .setDescription(`Witamy serdecznie <@${member.id}>!\nMamy nadzieję, że miło spędzisz czas w naszym community.`)
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 512 }))
        .setImage("https://i.imgur.com/tauC5AB.png")
        .setFooter({ text: "by GRUBY" })
        .setTimestamp();

      // Wysyłamy embed
      await channel.send({ embeds: [embed] });
      console.log(`Wysłano powitanie dla ${member.user.tag}`);
    } catch (error) {
      console.error("Błąd przy wysyłaniu powitania:", error);
    }
  }
};
