import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TelegramClientService } from './telegram-client/telegram-client.service';
import { SummarizerService } from './summarizer/summarizer.service';
import { BotService } from './bot/bot.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  providers: [TelegramClientService, SummarizerService, BotService],
})
export class AppModule {}
