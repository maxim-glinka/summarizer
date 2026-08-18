/// <reference path="../types/input.d.ts" />
import 'dotenv/config';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import input from 'input';

async function main() {
  const apiId = Number(process.env.TELEGRAM_API_ID);
  const apiHash = process.env.TELEGRAM_API_HASH;

  if (!apiId || !apiHash) {
    console.error(
      'Set TELEGRAM_API_ID and TELEGRAM_API_HASH in .env first (get them from https://my.telegram.org/apps).',
    );
    process.exit(1);
  }

  const client = new TelegramClient(new StringSession(''), apiId, apiHash, {
    connectionRetries: 5,
  });

  await client.start({
    phoneNumber: async () => await input.text('Phone number (with country code): '),
    password: async () => await input.text('2FA password (leave empty if none): '),
    phoneCode: async () => await input.text('Login code sent to your Telegram app: '),
    onError: (err) => console.error(err),
  });

  console.log('\nLogin successful. Add this to your .env as TELEGRAM_SESSION:\n');
  console.log(client.session.save());

  await client.destroy();
  process.exit(0);
}

main();
