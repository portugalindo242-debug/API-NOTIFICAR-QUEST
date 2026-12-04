import dotenv from 'dotenv';
dotenv.config();

import { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import fs from 'fs';

// ─── CONFIG ───────────────────────────────────────────────────────────────────
const CONFIG = {
  token:           process.env.BOT_TOKEN,
  sourceChannelId: process.env.SOURCE_CHANNEL_ID,   // canal #questnotify do Discoby
  destChannelId:   process.env.DEST_CHANNEL_ID,     // seu canal de notificações
  destGuildId:     process.env.DEST_GUILD_ID,       // seu servidor
  pollIntervalMs:  5 * 60 * 1000,                   // checa a cada 5 minutos
  seenFile:        './seen_quests.json',
  allowedRegioes:  ['GLOBAL', 'Brasil', 'Todas as regiões', 'todas as regiões'],
};
// ──────────────────────────────────────────────────────────────────────────────

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

function loadSeen() {
  if (!fs.existsSync(CONFIG.seenFile)) return new Set();
  try {
    return new Set(JSON.parse(fs.readFileSync(CONFIG.seenFile, 'utf8')));
  } catch {
    return new Set();
  }
}

function saveSeen(seen) {
  fs.writeFileSync(CONFIG.seenFile, JSON.stringify([...seen]), 'utf8');
}

function parseQuestEmbed(msg) {
  if (!msg.embeds?.length) return null;

  const embed = msg.embeds[0];
  if (!embed) return null;

  const title        = embed.title ?? embed.author?.name ?? 'Quest';
  const description  = embed.description ?? '';
  const imageUrl     = embed.image?.url ?? embed.thumbnail?.url ?? null;
  const color        = embed.color ?? 0x5865F2;
  const fields       = embed.fields ?? [];

  const recompensa   = fields.find(f => f.name.toLowerCase().includes('recompensa'))?.value ?? '—';
  const tarefa       = fields.find(f => f.name.toLowerCase().includes('tarefa'))?.value      ?? '—';
  const disponivelEm = fields.find(f =>
    f.name.toLowerCase().includes('dispon') || f.name.toLowerCase().includes('regi')
  )?.value ?? 'Global';
  const terminaEm    = fields.find(f =>
    f.name.toLowerCase().includes('termina') || f.name.toLowerCase().includes('expira')
  )?.value ?? '—';

  const questLink = msg.components
    ?.flatMap(row => row.components)
    .find(c => c.url)?.url ?? null;

  return { title, description, imageUrl, color, recompensa, tarefa, disponivelEm, terminaEm, questLink };
}

function regiaoPermitida(disponivelEm) {
  return CONFIG.allowedRegioes.some(r =>
    disponivelEm.toLowerCase().includes(r.toLowerCase())
  );
}

function buildEmbed(quest) {
  const embed = new EmbedBuilder()
    .setTitle(`🎯 ${quest.title}`)
    .setColor(quest.color)
    .addFields(
      { name: '🎁 Recompensa',    value: quest.recompensa,   inline: true },
      { name: '📋 Tarefa',        value: quest.tarefa,       inline: true },
      { name: '🌐 Disponível em', value: quest.disponivelEm, inline: true },
      { name: '⏰ Termina em',    value: quest.terminaEm,    inline: true },
    )
    .setFooter({ text: 'Discoby Quest Notifier' })
    .setTimestamp();

  if (quest.description) embed.setDescription(quest.description);
  if (quest.imageUrl)    embed.setImage(quest.imageUrl);

  return embed;
}

async function poll() {
  const seen = loadSeen();

  try {
    const srcChannel = await client.channels.fetch(CONFIG.sourceChannelId);
    const dstChannel = await client.channels.fetch(CONFIG.destChannelId);

    if (!srcChannel?.isTextBased() || !dstChannel?.isTextBased()) {
      console.error('[poll] canal fonte ou destino inválido');
      return;
    }

    const messages = await srcChannel.messages.fetch({ limit: 20 });
    const sorted   = [...messages.values()].sort((a, b) => a.createdTimestamp - b.createdTimestamp);

    for (const msg of sorted) {
      if (seen.has(msg.id)) continue;
      seen.add(msg.id);

      const quest = parseQuestEmbed(msg);
      if (!quest) continue;
      if (!regiaoPermitida(quest.disponivelEm)) continue;

      const embed = buildEmbed(quest);
      const components = [];

      if (quest.questLink) {
        const btn = new ButtonBuilder()
          .setLabel('🔗 Abrir Quest')
          .setStyle(ButtonStyle.Link)
          .setURL(quest.questLink);
        components.push(new ActionRowBuilder().addComponents(btn));
      }

      await dstChannel.send({
        content: `📣 **Nova Quest disponível!**`,
        embeds: [embed],
        ...(components.length ? { components } : {}),
      });

      console.log(`[+] Postado: ${quest.title} | Região: ${quest.disponivelEm}`);
    }

    saveSeen(seen);
  } catch (err) {
    console.error('[poll error]', err.message);
  }
}

client.once('ready', () => {
  console.log(`[quest-notifier] online como ${client.user.tag}`);
  poll();
  setInterval(poll, CONFIG.pollIntervalMs);
});

client.login(CONFIG.token);
