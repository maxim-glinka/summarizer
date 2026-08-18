# summarizer

Telegram bot that reads the last 24h of posts from a configured list of channels,
asks an LLM your personal question about them, and replies with the answer.

## How it works

- A **Telegram user client** ([gramjs](https://gram.js.org/)) logs in with your own account
  to read message history from public channels (the Bot API can't do this for channels
  you don't administer).
- A **Telegram bot** ([Telegraf](https://telegraf.js.org/)) is what you actually talk to —
  send it `/digest` and it fetches, summarizes, and replies. Only your own Telegram user id
  is allowed to use it.
- **OpenAI (`gpt-4o-mini`)** does the summarization.
- Channels and the question live in `.env` (`DIGEST_CHANNELS` / `DIGEST_QUESTION`) — edit
  those and send `/digest` again, no restart needed.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env`.
3. Create a Telegram API app at https://my.telegram.org/apps and put the `api_id` / `api_hash`
   into `TELEGRAM_API_ID` / `TELEGRAM_API_HASH` in `.env`.
4. Run `npm run login`. It logs in with your phone number (one-time, prompts for the code
   Telegram sends you, and your 2FA password if you have one) and prints a session string —
   paste it into `TELEGRAM_SESSION` in `.env`.
5. Create a bot with [@BotFather](https://t.me/BotFather), put the token into `BOT_TOKEN`.
6. Get your numeric Telegram user id (e.g. from [@userinfobot](https://t.me/userinfobot)),
   put it into `ALLOWED_USER_ID`.
7. Put an OpenAI key into `OPENAI_API_KEY`.
8. Set `DIGEST_CHANNELS` (comma-separated usernames, without `@`) and `DIGEST_QUESTION` in `.env`.
9. `npm run start:dev`
10. Message your bot on Telegram: `/start`, then `/digest`.

## Notes / MVP limits

- Single user only (whoever's id is in `ALLOWED_USER_ID`).
- On-demand only — send `/digest` whenever you want a summary; nothing runs on a schedule.
- Caps at 300 fetched messages per channel to bound cost; if a channel is extremely high-volume
  the oldest of today's posts past that cap won't be included.
- `gramjs` (the `telegram` package) is in maintenance mode upstream (archived in favor of a fork
  called `teleproto`); it still works fine for this use case, but worth knowing if you extend this.
