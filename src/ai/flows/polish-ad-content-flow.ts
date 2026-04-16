
'use server';
/**
 * @fileOverview An AI agent that polishes and optimizes advertisement text for Telegram.
 *
 * - polishAdContent - A function that handles the text polishing process.
 * - PolishAdContentInput - The input type for the polishAdContent function.
 * - PolishAdContentOutput - The return type for the polishAdContent function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PolishAdContentInputSchema = z.object({
  text: z.string().describe('The current advertisement text content.'),
  tone: z.enum(['professional', 'casual', 'urgent', 'friendly']).default('professional').describe('The desired tone for the ad.'),
});
export type PolishAdContentInput = z.infer<typeof PolishAdContentInputSchema>;

const PolishAdContentOutputSchema = z.object({
  polishedText: z.string().describe('The refined and optimized advertisement text.'),
  rationale: z.string().describe('A brief explanation of the changes made.'),
});
export type PolishAdContentOutput = z.infer<typeof PolishAdContentOutputSchema>;

export async function polishAdContent(input: PolishAdContentInput): Promise<PolishAdContentOutput> {
  return polishAdContentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'polishAdContentPrompt',
  input: {schema: PolishAdContentInputSchema},
  output: {schema: PolishAdContentOutputSchema},
  prompt: `You are an expert Telegram copywriter. Your goal is to rewrite the following advertisement text to be more engaging, high-converting, and suitable for the Telegram Ads platform (max 256 characters).

Current Text: {{{text}}}
Desired Tone: {{{tone}}}

Rules:
1. Stay under 256 characters.
2. Use emojis sparingly but effectively.
3. Make the Call to Action (CTA) clear.
4. Ensure the text matches the requested tone.

Provide the polished text and a short rationale for your improvements.`,
});

const polishAdContentFlow = ai.defineFlow(
  {
    name: 'polishAdContentFlow',
    inputSchema: PolishAdContentInputSchema,
    outputSchema: PolishAdContentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) throw new Error('AI polishing failed.');
    return output;
  }
);
