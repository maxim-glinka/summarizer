import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';

export interface ChannelPost {
  channel: string;
  date: Date;
  text: string;
}

const MAX_MESSAGES_PER_CHANNEL = 300;

@Injectable()
export class TelegramClientService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramClientService.name);
  private readonly client: TelegramClient;

  constructor(private readonly configService: ConfigService) {
    const apiId = Number(this.configService.get<string>('TELEGRAM_API_ID'));
    const apiHash = this.configService.get<string>('TELEGRAM_API_HASH') ?? '';
    const sessionString = this.configService.get<string>('TELEGRAM_SESSION') ?? '';

    if (!apiId || !apiHash || !sessionString) {
      throw new Error(
        'TELEGRAM_API_ID, TELEGRAM_API_HASH and TELEGRAM_SESSION must be set. Run `npm run login` to generate a session.',
      );
    }

    this.client = new TelegramClient(new StringSession(sessionString), apiId, apiHash, {
      connectionRetries: 5,
    });
  }

  async onModuleInit() {
    await this.client.connect();
    this.logger.log('Connected to Telegram as a user client.');
  }

  async onModuleDestroy() {
    await this.client.destroy();
  }

  async fetchLast24h(channels: string[]): Promise<ChannelPost[]> {
    const cutoffUnix = Math.floor(Date.now() / 1000) - 24 * 60 * 60;
    const posts: ChannelPost[] = [];

    for (const channel of channels) {
      try {
        const messages = await this.client.getMessages(channel, { limit: MAX_MESSAGES_PER_CHANNEL });
        for (const msg of messages) {
          if (!msg.date || msg.date < cutoffUnix) continue;
          const text = msg.message?.trim();
          if (!text) continue;
          posts.push({ channel, date: new Date(msg.date * 1000), text });
        }
      } catch (err) {
        this.logger.error(`Failed to fetch messages from ${channel}: ${(err as Error).message}`);
      }
    }

    return posts.sort((a, b) => a.date.getTime() - b.date.getTime());
  }
}
