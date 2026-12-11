import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';
import type { AdRequest, AdResult, LlmProvider } from './llm-provider.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

const LANGUAGE_NAMES = { ar: 'Arabic', fr: 'French', en: 'English' } as const;

@Injectable()
export class GroqProvider implements LlmProvider {
  constructor(private readonly config: ConfigService<Env, true>) {}

  async writeAds(input: AdRequest): Promise<AdResult> {
    const model = this.config.get('GROQ_MODEL', { infer: true });
    const apiKey = this.config.get('GROQ_API_KEY', { infer: true });

    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: `You write short, persuasive ads for online store products. Write in ${LANGUAGE_NAMES[input.language]}.`,
          },
          {
            role: 'user',
            content: `Product: ${input.productName}\nDescription: ${input.description}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Groq request failed: ${response.status} ${await response.text()}`,
      );
    }

    const data = (await response.json()) as {
      choices: { message: { content: string } }[];
    };
    return { text: data.choices[0].message.content, model };
  }
}
