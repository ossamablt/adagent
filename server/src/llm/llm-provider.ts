import { z } from 'zod';

export type AdLanguage = 'ar' | 'fr' | 'en';

export interface AdRequest {
  productName: string;
  description: string;
  language: AdLanguage;
}

// One ad. The model must return this shape; we check it with Zod.
export const adSchema = z.object({
  title: z.string().trim().min(1),
  text: z.string().trim().min(1),
  cta: z.string().trim().min(1),
});
export type Ad = z.infer<typeof adSchema>;

export const AD_COUNT = 3;

export interface AdResult {
  /** Always exactly AD_COUNT ads. */
  ads: Ad[];
  model: string;
}

// The rest of the app only talks to this interface, never to Groq directly.
// To switch vendor, write another class that implements it and change the
// provider in LlmModule — nothing else moves.
export interface LlmProvider {
  writeAds(input: AdRequest): Promise<AdResult>;
}

// Injection token (interfaces don't exist at run time, so Nest needs a value).
export const LLM_PROVIDER = Symbol('LLM_PROVIDER');
