require("dotenv").config();
const { App } = require("@slack/bolt");

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
  appToken: process.env.SLACK_APP_TOKEN,
});

const replies = [
  {
    keywords: ["website", "site"],
    reply: ":arcadai-pfp: Website\nhttps://arcadai.hackclub.com",
  },
  {
    keywords: ["is it live", "is this live", "is it launched", "launched", "has it started", "started", "running"],
    reply: ":arcadius: Hello there!\n\nIf you mean whether ArcadAI is live, then yep—it is!\n\nVisit https://arcadai.hackclub.com for everything you need to get started.\n\nIf you meant something else, please wait for the @arcadai crew to reply.",
  },
  {
    keywords: ["retro handheld", "console", "handheld"],
    reply: ":arcadai: The Retro Handheld is one of the rewards you can redeem through ArcadAI.",
  },
  {
    keywords: ["workshop", "club"],
    reply: ":arcadai: Want to host an ArcadAI workshop with your Hack Club?\n\nEverything you need can be found here:\nhttps://arcadai.hackclub.com",
  },
  {
    keywords: ["sponsor", "hq sponsor"],
    reply: ":arcadius: Jared, the Clubs Lead at Hack Club, is sponsoring ArcadAI :arcadai-cat-dance:",
  },
  {
    keywords: ["help"],
    reply: ":arcadius: Need help?\n\nFeel free to ping @arcadai and one of the crew members will be happy to help!",
  },
  {
    keywords: ["beginner", "new", "first game"],
    reply: ":arcadai-cat-dance: ArcadAI is beginner friendly!\n\nWhether it's your first game or your hundredth, the goal is to learn, experiment and ship something you're proud of.",
  },
];

/**
 * 1. DYNAMIC CHANNEL MONITOR (Auto-threads without pings)
 */
app.event("message", async ({ event, say, client }) => {
  if (event.bot_id || !event.text) return;

  // DM protection
  if (event.channel_type === "im") {
    if (event.user !== process.env.OWNER_ID) {
      await say(":arcadius: High score! But I only reply in public channels. Please drop your questions in the main channel so the @arcadai crew can help!");
    }
    return;
  }

  const text = event.text.trim().toLowerCase();
  const targetThreadTs = event.thread_ts || event.ts;

  // Auto-reactions
  if (text.includes("ship") || text.includes("done")) {
    await client.reactions.add({
      channel: event.channel,
      timestamp: event.ts,
      name: "arcadai-cat-dance",
    });
    return;
  }

  // Scan text and thread the answer automatically
  for (const item of replies) {
    if (item.keywords.some((k) => text.includes(k))) {
      await say({
        text: item.reply,
        thread_ts: targetThreadTs
      });
      return;
    }
  }
});

/**
 * 2. CLEAN /ANNOUNCE SLASH COMMAND (No headers, drops exactly what you type)
 */
app.command("/announce", async ({ command, ack, client }) => {
  await ack();
  if (command.user_id !== process.env.OWNER_ID) return;

  await client.chat.postMessage({
    channel: command.channel_id,
    text: command.text,
  });
});

/**
 * 3. /REPLY SLASH COMMAND
 */
app.command("/reply", async ({ command, ack, client }) => {
  await ack();
  if (command.user_id !== process.env.OWNER_ID) return;

  const args = command.text.trim().split(" ");
  const threadTs = args[0];
  const replyText = args.slice(1).join(" ");

  if (!threadTs || !replyText) return;

  await client.chat.postMessage({
    channel: command.channel_id,
    thread_ts: threadTs,
    text: `:arcadai: ${replyText}`,
  });
});

/**
 * 4. /BROADCAST SLASH COMMAND
 */
app.command("/broadcast", async ({ command, ack, client }) => {
  await ack();
  if (command.user_id !== process.env.OWNER_ID) return;

  const args = command.text.trim().split(" ");
  const channelMatch = args[0].match(/<#([^|>]+)/);
  const targetChannel = channelMatch ? channelMatch[1] : null;
  const messageText = args.slice(1).join(" ");

  if (!targetChannel || !messageText) return;

  await client.chat.postMessage({
    channel: targetChannel,
    text: messageText,
  });
});

(async () => {
  await app.start();
  console.log("⚡ Arcat is monitoring channels and ready!");
})();