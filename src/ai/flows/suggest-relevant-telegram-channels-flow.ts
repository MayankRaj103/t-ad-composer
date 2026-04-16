'use server';
/**
 * @fileOverview An AI agent that suggests relevant Telegram channels based on ad content and existing selections.
 *
 * - suggestRelevantTelegramChannels - A function that handles the channel suggestion process.
 * - SuggestRelevantTelegramChannelsInput - The input type for the suggestRelevantTelegramChannels function.
 * - SuggestRelevantTelegramChannelsOutput - The return type for the suggestRelevantTelegramChannels function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestRelevantTelegramChannelsInputSchema = z.object({
  adText: z
    .string()
    .describe('The main text content of the advertisement.'),
  adTitles: z
    .array(z.string())
    .describe('A list of titles or headlines for the advertisement.'),
  promotionUrl: z.string().url().describe('The URL the advertisement will promote.'),
  seedChannels: z
    .array(z.string())
    .optional()
    .describe('A list of channels already selected by the user to use as a reference for similarity.'),
});
export type SuggestRelevantTelegramChannelsInput = z.infer<
  typeof SuggestRelevantTelegramChannelsInputSchema
>;

const SuggestRelevantTelegramChannelsOutputSchema = z.object({
  suggestedChannels: z
    .array(z.string())
    .min(1)
    .max(10)
    .describe('A list of 1 to 10 relevant Telegram channel names or IDs.'),
});
export type SuggestRelevantTelegramChannelsOutput = z.infer<
  typeof SuggestRelevantTelegramChannelsOutputSchema
>;

export async function suggestRelevantTelegramChannels(
  input: SuggestRelevantTelegramChannelsInput
): Promise<SuggestRelevantTelegramChannelsOutput> {
  return suggestRelevantTelegramChannelsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestRelevantTelegramChannelsPrompt',
  input: {schema: SuggestRelevantTelegramChannelsInputSchema},
  output: {schema: SuggestRelevantTelegramChannelsOutputSchema},
  prompt: `You are an expert in Telegram advertising and channel targeting.

Your task is to analyze the provided ad content and any existing target channels, and then suggest 1 to 10 highly relevant Telegram channels for targeting this advertisement.
Focus on channels whose audience would be most interested in the ad's content and the promoted product/service.

Ad Text: {{{adText}}}
Ad Titles: {{#each adTitles}}- {{{this}}}\n{{/each}}
Promotion URL: {{{promotionUrl}}}

{{#if seedChannels}}
The user has already selected these channels:
{{#each seedChannels}}- {{{this}}}\n{{/each}}
Please suggest channels that are similar in niche and audience to these existing selections.
{{/if}}

Based on the above, provide a list of relevant Telegram channel names or IDs that would be ideal for this campaign.`,
});

const suggestRelevantTelegramChannelsFlow = ai.defineFlow(
  {
    name: 'suggestRelevantTelegramChannelsFlow',
    inputSchema: SuggestRelevantTelegramChannelsInputSchema,
    outputSchema: SuggestRelevantTelegramChannelsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('No output received from the AI model.');
    }
    return output;
  }
);
