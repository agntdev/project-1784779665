import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  inlineButton,
  inlineKeyboard,
  paginate,
} from "../toolkit/index.js";
import {
  getStories,
  addStory,
  getDeliveryLog,
  now,
  type Story,
} from "../data/store.js";

const composer = new Composer<Ctx>();

const ADMIN_PANEL = "⚙️ Admin Panel\n\nकहानियाँ प्रबंधित करें:";

function adminKeyboard() {
  return inlineKeyboard([
    [inlineButton("📚 कहानी जोड़ें", "admin:add")],
    [inlineButton("📖 कहानियाँ देखें", "admin:list:page:0")],
    [inlineButton("📊 रिपोर्ट", "admin:digest")],
    [inlineButton("⬅️ मेनू", "menu:main")],
  ]);
}

composer.command("admin", async (ctx) => {
  await ctx.reply(ADMIN_PANEL, { reply_markup: adminKeyboard() });
});

composer.callbackQuery("admin:add", async (ctx) => {
  ctx.session.adminStep = "awaiting_title";
  ctx.session.pendingStory = {};
  await ctx.answerCallbackQuery();
  await ctx.reply("📚 कहानी का शीर्षक लिखें:", {
    reply_markup: { force_reply: true, selective: false },
  });
});

async function showStoryList(ctx: Ctx, page: number) {
  const stories = await getStories();

  if (stories.length === 0) {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      "अभी कोई कहानी नहीं है। कहानी जोड़ने के लिए '📚 कहानी जोड़ें' पर टैप करें।",
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ मेनू", "menu:main")]]) },
    );
    return;
  }

  const { pageItems, controls, totalPages, page: actualPage } = paginate(stories, {
    page,
    perPage: 5,
    callbackPrefix: "admin:list:page",
    prevLabel: "« पिछला",
    nextLabel: "अगला »",
  });

  let text = `📖 कहानियाँ (${stories.length} कुल)\n\n`;
  for (const story of pageItems) {
    text += `• ${story.title}\n`;
  }
  text += `\nपृष्ठ ${actualPage + 1}/${totalPages}`;

  await ctx.answerCallbackQuery();
  await ctx.editMessageText(text, { reply_markup: controls });
}

composer.callbackQuery(/^admin:list:page:(\d+)$/, async (ctx) => {
  const page = parseInt(ctx.match[1], 10);
  await showStoryList(ctx, page);
});

composer.callbackQuery("admin:digest", async (ctx) => {
  const log = await getDeliveryLog();
  const todayStart = new Date(now());
  todayStart.setHours(0, 0, 0, 0);
  const todayMs = todayStart.getTime();

  const todayEntries = log.filter((e) => e.timestamp >= todayMs);
  const uniqueUsers = new Set(todayEntries.map((e) => e.userId));

  let text: string;
  if (todayEntries.length === 0) {
    text = "📊 आज कोई कहानी नहीं दिखाई गई।";
  } else {
    text = "📊 आज की रिपोर्ट:\n\n";
    text += `कुल कहानियाँ: ${todayEntries.length}\n`;
    text += `अद्वितीय उपयोगकर्ता: ${uniqueUsers.size}`;
  }

  await ctx.answerCallbackQuery();
  await ctx.editMessageText(text, {
    reply_markup: inlineKeyboard([[inlineButton("⬅️ मेनू", "menu:main")]]),
  });
});

composer.on("message:text", async (ctx, next) => {
  if (ctx.message.entities?.some((e) => e.type === "bot_command")) {
    await next();
    return;
  }

  if (ctx.session.adminStep === "awaiting_title") {
    ctx.session.pendingStory = { title: ctx.message.text };
    ctx.session.adminStep = "awaiting_body";
    await ctx.reply("📝 अब कहानी का मुख्य भाग लिखें:", {
      reply_markup: { force_reply: true, selective: false },
    });
    return;
  }

  if (ctx.session.adminStep === "awaiting_body") {
    const title = ctx.session.pendingStory?.title ?? "बिना शीर्षक";
    const body = ctx.message.text;
    const story: Story = {
      id: `story_custom_${Date.now()}`,
      title,
      body,
      tags: ["custom", "mama-bhanja"],
    };

    await addStory(story);

    ctx.session.adminStep = undefined;
    ctx.session.pendingStory = undefined;

    await ctx.reply(`✅ "${story.title}" कहानी जोड़ दी गई!`, {
      reply_markup: inlineKeyboard([
        [inlineButton("📚 और जोड़ें", "admin:add")],
        [inlineButton("⬅️ मेनू", "menu:main")],
      ]),
    });
    return;
  }

  await next();
});

export default composer;
