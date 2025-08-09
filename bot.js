const { Telegraf } = require('telegraf');
const { BOT_TOKEN, ADMIN_ID, ALLOWED_CHANNEL_IDS } = require('./config');

const bot = new Telegraf(BOT_TOKEN);

// Pending join requests disimpan dalam memori
const pendingUsers = {}; // key = `${channelId}:${userId}`

bot.on('chat_join_request', async (ctx) => {
  const user = ctx.chatJoinRequest.from;
  const userId = user.id;
  const username = user.username ? `@${user.username}` : `${user.first_name}`;
  const channelId = ctx.chatJoinRequest.chat.id;
  const channelTitle = ctx.chatJoinRequest.chat.title;

  if (!ALLOWED_CHANNEL_IDS.includes(channelId)) {
    console.log(`❌ Join request dari channel tidak dikenal: ${channelId}`);
    return;
  }

  const key = `${channelId}:${userId}`;
  pendingUsers[key] = ctx.chatJoinRequest;

  await ctx.telegram.sendMessage(
    ADMIN_ID,
    `🔔 <b>Permintaan join baru</b>\n\n👤 <b>Nama:</b> ${username}\n🆔 <b>ID:</b> <code>${userId}</code>\n📢 <b>Channel:</b> ${channelTitle}\n\n✅ Approve: <code>/approve ${channelId} ${userId}</code>\n❌ Tolak: <code>/deny ${channelId} ${userId}</code>`,
    { parse_mode: 'HTML' }
  );
});

bot.command('approve', async (ctx) => {
  if (ctx.from.id.toString() !== ADMIN_ID) {
    return ctx.reply('❌ Kamu bukan admin.');
  }

  const [_, channelIdRaw, userIdRaw] = ctx.message.text.split(' ');
  const channelId = parseInt(channelIdRaw);
  const userId = userIdRaw;
  const key = `${channelId}:${userId}`;

  if (!pendingUsers[key]) {
    return ctx.reply('⚠️ Tidak ada permintaan pending untuk kombinasi itu.');
  }

  try {
    await ctx.telegram.approveChatJoinRequest(channelId, parseInt(userId));
    delete pendingUsers[key];
    ctx.reply(`✅ User <code>${userId}</code> berhasil di-approve di channel <code>${channelId}</code>.`, { parse_mode: 'HTML' });
  } catch (err) {
    console.error('❌ Gagal approve:', err);
    ctx.reply('❌ Gagal approve. Pastikan bot adalah admin di channel tersebut.');
  }
});

bot.command('deny', async (ctx) => {
  if (ctx.from.id.toString() !== ADMIN_ID) {
    return ctx.reply('❌ Kamu bukan admin.');
  }

  const [_, channelIdRaw, userIdRaw] = ctx.message.text.split(' ');
  const channelId = parseInt(channelIdRaw);
  const userId = userIdRaw;
  const key = `${channelId}:${userId}`;

  if (!pendingUsers[key]) {
    return ctx.reply('⚠️ Tidak ada permintaan pending untuk kombinasi itu.');
  }

  try {
    await ctx.telegram.declineChatJoinRequest(channelId, parseInt(userId));
    delete pendingUsers[key];
    ctx.reply(`❌ User <code>${userId}</code> telah ditolak dari channel <code>${channelId}</code>.`, { parse_mode: 'HTML' });
  } catch (err) {
    console.error('❌ Gagal tolak:', err);
    ctx.reply('❌ Gagal menolak. Pastikan bot adalah admin di channel tersebut.');
  }
});

// Jalankan bot
bot.launch();
console.log('🤖 Bot Telegram siap berjalan...');
