import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Telegraf } from 'telegraf';
import { loadDigestConfig } from '../config/load-digest-config';
import { SummarizerService } from '../summarizer/summarizer.service';
import { TelegramClientService } from '../telegram-client/telegram-client.service';

const TELEGRAM_MESSAGE_LIMIT = 4096;

@Injectable()
export class BotService implements OnModuleInit {
  private readonly logger = new Logger(BotService.name);
  private readonly bot: Telegraf;
  private readonly allowedUserId: number;

  constructor(
    private readonly configService: ConfigService,
    private readonly telegramClientService: TelegramClientService,
    private readonly summarizerService: SummarizerService,
  ) {
    const botToken = this.configService.get<string>('BOT_TOKEN');
    if (!botToken) throw new Error('BOT_TOKEN must be set.');

    this.allowedUserId = Number(this.configService.get<string>('ALLOWED_USER_ID'));
    if (!this.allowedUserId) throw new Error('ALLOWED_USER_ID must be set.');

    this.bot = new Telegraf(botToken);
  }

  onModuleInit() {
    this.bot.use((ctx, next) => {
      if (ctx.from?.id !== this.allowedUserId) return;
      return next();
    });

    this.bot.start((ctx) =>
      ctx.reply('Send /digest to get a summary of the last 24h from your configured channels.'),
    );

    this.bot.command('digest', (ctx) => this.handleDigest(ctx));

    this.bot.launch();
    this.logger.log('Telegram bot launched.');

    process.once('SIGINT', () => this.bot.stop('SIGINT'));
    process.once('SIGTERM', () => this.bot.stop('SIGTERM'));
  }

  private async handleDigest(ctx: any) {
    try {
      const { channels, question } = loadDigestConfig();
      await ctx.reply(`Fetching the last 24h from: ${channels.join(', ')}...`);

      const posts = await this.telegramClientService.fetchLast24h(channels);
      const answer = await this.summarizerService.summarize(question, posts);

      for (const chunk of this.splitMessage(answer)) {
        await ctx.reply(chunk);
      }
    } catch (err) {
      this.logger.error(err);
      await ctx.reply(`Something went wrong: ${(err as Error).message}`);
    }
  }

  private splitMessage(text: string): string[] {
    if (text.length <= TELEGRAM_MESSAGE_LIMIT) return [text];

    const chunks: string[] = [];
    for (let i = 0; i < text.length; i += TELEGRAM_MESSAGE_LIMIT) {
      chunks.push(text.slice(i, i + TELEGRAM_MESSAGE_LIMIT));
    }
    return chunks;
  }
}
