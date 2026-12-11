import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import type { Env } from '../config/env.js';
import { AD_COUNT, adSchema } from './llm-provider.js';
import type { AdRequest, AdResult, LlmProvider } from './llm-provider.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 2;

const LANGUAGE_NAMES = { ar: 'Arabic', fr: 'French', en: 'English' } as const;

// The model must return at least AD_COUNT valid ads; extras are dropped.
const responseSchema = z.object({ ads: z.array(adSchema).min(AD_COUNT) });

@Injectable()
export class GroqProvider implements LlmProvider {
  private readonly logger = new Logger(GroqProvider.name);

  constructor(private readonly config: ConfigService<Env, true>) {}

  async writeAds(input: AdRequest): Promise<AdResult> {
    const model = this.config.get('GROQ_MODEL', { infer: true });

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const content = await this.callGroq(input, model);
      try {
        const parsed = responseSchema.parse(JSON.parse(content));
        return { ads: parsed.ads.slice(0, AD_COUNT), model };
      } catch (error) {
        // Bad JSON or wrong shape: try once more before giving up.
        this.logger.warn(
          `Attempt ${attempt}/${MAX_ATTEMPTS}: model output was invalid (${error instanceof Error ? error.message.slice(0, 200) : 'unknown'})`,
        );
      }
    }
    throw new Error(`Groq did not return ${AD_COUNT} valid ads`);
  }

  private async callGroq(input: AdRequest, model: string): Promise<string> {
    const apiKey = this.config.get('GROQ_API_KEY', { infer: true });

    const response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify({
        model,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: [
              'You write short, persuasive ads for online store products.',
              `Write exactly ${AD_COUNT} different ads in ${LANGUAGE_NAMES[input.language]}.`,
              'Use ONLY facts stated in the product description. Do not invent materials, certifications, discounts or features.',
              'Reply with JSON only, in this exact shape:',
              '{"ads":[{"title":"short headline","text":"1-2 sentence body","cta":"call to action"}]}',
              `The "ads" array must contain exactly ${AD_COUNT} items.`,
            ].join('\n'),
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
    return data.choices[0].message.content;
  }
}
