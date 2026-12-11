export type AdLanguage = 'ar' | 'fr' | 'en';

export interface AdRequest {
  productName: string;
  description: string;
  language: AdLanguage;
}

export interface AdResult {
  text: string;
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
