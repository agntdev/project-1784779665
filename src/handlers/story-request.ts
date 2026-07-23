import { Composer } from "grammy";
import type { Ctx } from "../bot.js";
import {
  registerMainMenuItem,
  inlineButton,
  inlineKeyboard,
} from "../toolkit/index.js";
import {
  getStories,
  addDelivery,
  getGlobalData,
} from "../data/store.js";

registerMainMenuItem({ label: "📖 नयी कहानी", data: "story:request", order: 10 });

const composer = new Composer<Ctx>();

function storyKeyboard(storyId: string) {
  return inlineKeyboard([
    [inlineButton("एक और", "story:request")],
    [inlineButton("📋 साझा करें", `story:share:${storyId}`)],
    [inlineButton("⬅️ मुख्य मेनू", "menu:main")],
  ]);
}

function formatStory(story: { title: string; body: string; moral?: string }): string {
  let text = `📖 ${story.title}\n\n${story.body}`;
  if (story.moral) text += `\n\n💡 ${story.moral}`;
  return text;
}

composer.callbackQuery("story:request", async (ctx) => {
  const userId = ctx.from?.id ?? 0;
  const stories = await getStories();

  if (stories.length === 0) {
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
      "अभी कोई कहानी उपलब्ध नहीं है। कृपया बाद में दोबारा देखें।",
      { reply_markup: inlineKeyboard([[inlineButton("⬅️ मुख्य मेनू", "menu:main")]]) },
    );
    return;
  }

  const seen = ctx.session.seenStories ?? [];
  let unseen = stories.filter((s) => !seen.includes(s.id));

  if (unseen.length === 0) {
    ctx.session.seenStories = [];
    unseen = [...stories];
  }

  const story = unseen[0];

  ctx.session.seenStories = [...(ctx.session.seenStories ?? []), story.id];

  await addDelivery({ userId, storyId: story.id, timestamp: Date.now() });

  await ctx.answerCallbackQuery();
  await ctx.editMessageText(formatStory(story), {
    reply_markup: storyKeyboard(story.id),
  });
});

composer.callbackQuery(/^story:share:(.+)$/, async (ctx) => {
  const storyId = ctx.match[1];
  const stories = await getStories();
  const story = stories.find((s) => s.id === storyId);

  if (!story) {
    await ctx.answerCallbackQuery({ text: "कहानी नहीं मिली।" });
    return;
  }

  await ctx.answerCallbackQuery();
  await ctx.reply(formatStory(story));
});

export default composer;
