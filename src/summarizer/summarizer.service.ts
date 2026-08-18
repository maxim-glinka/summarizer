import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { ChannelPost } from '../telegram-client/telegram-client.service';

const MAX_NEWS_BLOCK_CHARS = 100_000;

@Injectable()
export class SummarizerService {
  private readonly client: OpenAI;

  constructor(private readonly configService: ConfigService) {
    this.client = new OpenAI({ apiKey: this.configService.get<string>('OPENAI_API_KEY') });
  }

  async summarize(question: string, posts: ChannelPost[]): Promise<string> {
    if (posts.length === 0) {
      return 'No posts found in the last 24 hours for the configured channels.';
    }

    let newsBlock = posts
      .map((p) => `[${p.channel} | ${p.date.toISOString()}]\n${p.text}`)
      .join('\n\n---\n\n');

    let truncated = false;
    if (newsBlock.length > MAX_NEWS_BLOCK_CHARS) {
      newsBlock = newsBlock.slice(0, MAX_NEWS_BLOCK_CHARS);
      truncated = true;
    }

    const completion = await this.client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You summarize a batch of Telegram channel posts from the last 24 hours to answer a specific personal question. ' +
            'Be concise, mention which channel each relevant point comes from, and clearly state if nothing relevant happened. ' +
            'Answer in the same language the question is written in.',
        },
        {
          role: 'user',
          content:
            `Question: ${question}\n\n` +
            `Posts from the last 24 hours (${posts.length} total${truncated ? ', truncated due to volume' : ''}):\n\n` +
            newsBlock,
        },
      ],
    });

    return completion.choices[0]?.message?.content ?? 'No response from the model.';
  }
}
