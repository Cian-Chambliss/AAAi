/**
 * Quickstart: Jev + AI SDK in 30 lines
 * 
 * Prerequisites:
 * 1. npm install @ai-sdk/typesafe-ai  (already in AAAi deps)
 * 2. export TYPESAFE_AI_API_KEY=your_key_here
 * 3. npx tsx examples/jev-quickstart.ts
 */

import { createTypeSafeAi } from '@ai-sdk/typesafe-ai';
import { experimental_decide } from 'ai';

const typesafe = createTypeSafeAi({
  apiKey: process.env.TYPESAFE_AI_API_KEY ?? process.env.TYPESAFE_API_KEY,
});

async function decide(question: string, context: string) {
  const result = await experimental_decide({
    model: typesafe.decisionModel('jev-latest'),
    state: context,
    questions: {
      answer: {
        type: 'boolean',
        instructions: question,
        trueDescription: 'Yes',
        falseDescription: 'No',
      },
    },
  });
  return result.answers.answer.probability;
}

// Test it
const ctx = 'User says: "I want to cancel my subscription and get a refund for the unused portion."';

console.log('Context:', ctx);
console.log('\nDecisions:');
console.log('  Refund requested?', (await decide('Is the user asking for a refund?', ctx) * 100).toFixed(1) + '%');
console.log('  Cancel intent?', (await decide('Does the user want to cancel?', ctx) * 100).toFixed(1) + '%');
console.log('  Angry tone?', (await decide('Is the user expressing anger or frustration?', ctx) * 100).toFixed(1) + '%');

// Multi-question in one call (more efficient)
const multi = await experimental_decide({
  model: typesafe.decisionModel('jev-latest'),
  state: ctx,
  questions: {
    refund: { type: 'boolean', instructions: 'Asking for refund?' },
    cancel: { type: 'boolean', instructions: 'Wants to cancel?' },
    sentiment: {
      type: 'choice',
      instructions: 'User sentiment?',
      criteria: { positive: null, neutral: null, negative: null },
    },
  },
});

console.log('\nBatch result:');
console.log('  Refund:', (multi.answers.refund.probability * 100).toFixed(1) + '%');
console.log('  Cancel:', (multi.answers.cancel.probability * 100).toFixed(1) + '%');
console.log('  Sentiment:', multi.answers.sentiment.choice, multi.answers.sentiment.probabilities);