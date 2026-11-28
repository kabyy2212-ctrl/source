require('dotenv').config();
const {
  Client, GatewayIntentBits, Partials, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle,
  PermissionFlagsBits,
} = require('discord.js');
const config = require('./config');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // à activer dans le portail développeur
  ],
  partials: [Partials.Channel],
});

client.once('ready', () => console.log(`✅ Connecté en tant que ${client.user.tag}`));

// ───────────── Commande +whitelist ─────────────
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (message.content.trim().toLowerCase() !== `${config.prefix}whitelist`) return;

  if (config.commandeAdminSeulement &&
      !message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    return message.reply('❌ Tu n’as pas la permission d’utiliser cette commande.');
  }

  const embed = new EmbedBuilder()
    .setTitle(config.panneau.titre)
    .setDescription(config.panneau.description)
    .setColor(config.panneau.couleur);

  const bouton = new ButtonBuilder()
    .setCustomId('wl_ouvrir')
    .setLabel(config.panneau.boutonTexte)
    .setEmoji('📝')
    .setStyle(ButtonStyle.Primary);

  await message.channel.send({
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(bouton)],
  });
  message.delete().catch(() => {});
});

// ───────────── Interactions ─────────────
client.on('interactionCreate', async (interaction) => {
  try {
    // 1) Clic sur "Postuler" → ouvre la fenêtre pop-up
    if (interaction.isButton() && interaction.customId === 'wl_ouvrir') {
      if (interaction.member.roles.cache.has(config.roleWhitelist)) {
        return interaction.reply({ content: '✅ Tu es déjà whitelist !', ephemeral: true });
      }

      const modal = new ModalBuilder()
        .setCustomId('wl_modal')
        .setTitle('Candidature Whitelist');

      for (const q of config.questions.slice(0, 5)) {
        const input = new TextInputBuilder()
          .setCustomId(q.id)
          .setLabel(q.label.slice(0, 45))
          .setStyle(q.long ? TextInputStyle.Paragraph : TextInputStyle.Short)
          .setRequired(q.required !== false)
          .setMaxLength(Math.min(q.max || 1000, 1000));
        if (q.placeholder) input.setPlaceholder(q.placeholder.slice(0, 100));
        modal.addComponents(new ActionRowBuilder().addComponents(input));
      }
      return interaction.showModal(modal);
    }

    // 2) Envoi du formulaire → envoi dans le salon staff
    if (interaction.isModalSubmit() && interaction.customId === 'wl_modal') {
      const salon = await interaction.guild.channels.fetch(config.salonCandidatures).catch(() => null);
      if (!salon) {
        return interaction.reply({ content: '❌ Salon de candidatures introuvable (config).', ephemeral: true });
      }

      const embed = new EmbedBuilder()
        .setTitle('📋 Nouvelle candidature')
        .setColor(0xfaa61a)
        .setThumbnail(interaction.user.displayAvatarURL())
        .setDescription(`Candidat : ${interaction.user} (\`${interaction.user.tag}\`)`)
        .setTimestamp();

      for (const q of config.questions.slice(0, 5)) {
        const rep = interaction.fields.getTextInputValue(q.id) || '*Pas de réponse*';
        embed.addFields({ name: q.label.slice(0, 256), value: rep.slice(0, 1024) });
      }

      const boutons = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`wl_accept_${interaction.user.id}`).setLabel('Valider').setEmoji('✅').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`wl_refuse_${interaction.user.id}`).setLabel('Refuser').setEmoji('❌').setStyle(ButtonStyle.Danger),
      );

      await salon.send({ embeds: [embed], components: [boutons] });
      return interaction.reply({ content: '✅ Ta candidature a bien été envoyée !', ephemeral: true });
    }

    // 3) Boutons Valider / Refuser
    if (interaction.isButton() && /^wl_(accept|refuse)_\d+$/.test(interaction.customId)) {
      const estStaff = config.rolesStaff.length
        ? interaction.member.roles.cache.some((r) => config.rolesStaff.includes(r.id))
        : interaction.member.permissions.has(PermissionFlagsBits.ManageRoles);
      if (!estStaff) {
        return interaction.reply({ content: '❌ Tu ne peux pas traiter les candidatures.', ephemeral: true });
      }

      const [, action, userId] = interaction.customId.split('_');
      const accepte = action === 'accept';
      const membre = await interaction.guild.members.fetch(userId).catch(() => null);

      if (!membre) {
        return interaction.reply({ content: '⚠️ Ce membre a quitté le serveur.', ephemeral: true });
      }

      if (accepte) {
        try {
          await membre.roles.add(config.roleWhitelist);
        } catch {
          return interaction.reply({
            content: '❌ Impossible de donner le rôle. Vérifie que le rôle du bot est **au-dessus** du rôle whitelist.',
            ephemeral: true,
          });
        }
      }

      const embed = EmbedBuilder.from(interaction.message.embeds[0])
        .setColor(accepte ? 0x57f287 : 0xed4245)
        .addFields({
          name: accepte ? '✅ Candidature validée' : '❌ Candidature refusée',
          value: `Par ${interaction.user}`,
        });

      await interaction.update({ embeds: [embed], components: [] });

      membre.send(accepte
        ? `🎉 Ta candidature sur **${interaction.guild.name}** a été **acceptée** !`
        : `😔 Ta candidature sur **${interaction.guild.name}** a été **refusée**.`
      ).catch(() => {});
    }
  } catch (err) {
    console.error(err);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      interaction.reply({ content: '❌ Une erreur est survenue.', ephemeral: true }).catch(() => {});
    }
  }
});

client.login(process.env.TOKEN);
