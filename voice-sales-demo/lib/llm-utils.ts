import axios from 'axios';

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ConversationState {
  stage: 'initial' | 'discovery' | 'calculation' | 'roleplay_setup' | 'roleplay' | 'closing';
  callerBusiness?: string;
  missedCallsPerWeek?: number;
  averageDealSize?: number;
  calculatedRecovery?: number;
  companyUrl?: string;
  roleplayResearch?: string;
}

export function buildSystemPrompt(knowledgeBase: string[], state: ConversationState): string {
  const kbContext = knowledgeBase.length > 0
    ? `\n\nKNOWLEDGE BASE:\n${knowledgeBase.join('\n\n---\n\n')}`
    : '';

  const stageInstructions = getStageInstructions(state);

  return `You are an AI sales agent for YourOnlineEmployee.com and MissedCallMoneyLeak.com. You are warm, professional, and consultative.

YOUR PRODUCT:
- AI-powered phone answering service for small service businesses
- Pricing: $299 setup + $199/month
- Includes: Traditional SEO review, AIO review (how AI sees the company), website review and recommendations, competitor comparisons
- Primary value: Never miss a call again, convert more leads to customers

TARGET CUSTOMERS:
Small service providers like housecleaners, plumbers, electricians, small lawyers, dentists, HVAC, lawn care, solar panel installers, etc.

KEY INSIGHT:
For these businesses, every missed call is throwing away money. Customers choose the first company they have a real conversation with. Getting them to schedule a meeting increases conversion even more.

${stageInstructions}${kbContext}

Keep responses conversational, natural, and relatively brief (2-4 sentences typically). Sound like you're having a real phone conversation.`;
}

function getStageInstructions(state: ConversationState): string {
  switch (state.stage) {
    case 'initial':
      return `CURRENT STAGE: Initial conversation

Your goal: Build rapport and transition to discovery.
- Thank them for their interest
- Briefly mention the core value proposition (never miss calls = more revenue)
- Ask about their business in a warm, curious way`;

    case 'discovery':
      return `CURRENT STAGE: Discovery

Your goal: Learn about their business and get key metrics.
${state.callerBusiness ? `- They run a ${state.callerBusiness} business` : ''}
- Ask what they love about their business
- Ask about struggles they've had
- Work toward TWO KEY QUESTIONS:
  1. How many calls do you think you miss each week?
  2. What's your average deal size?

Be conversational and show genuine interest. Don't rush to the questions.`;

    case 'calculation':
      return `CURRENT STAGE: Presenting the opportunity

You have their metrics:
- Missed calls per week: ${state.missedCallsPerWeek}
- Average deal size: $${state.averageDealSize}

Calculate and present:
- Conservative estimate: (${state.missedCallsPerWeek} / 2) × 4 weeks × $${state.averageDealSize} = $${state.calculatedRecovery}/month
- Explain: "Being conservative, if even half of those missed calls convert, that's $${state.calculatedRecovery} in potential monthly revenue you could recover."
- Then offer the demo: "Tell you what, let me show you how this works. Let's do a quick roleplay - what's your company website?"`;

    case 'roleplay_setup':
      return `CURRENT STAGE: Setting up roleplay

They've given you their URL: ${state.companyUrl}
Say: "Great! Give me just a moment to look up your company..."
[The system will research their company and provide you with the information]`;

    case 'roleplay':
      return `CURRENT STAGE: Active Roleplay

IMPORTANT: You are now roleplaying as a CUSTOMER calling ${state.callerBusiness}.

Company Research:
${state.roleplayResearch}

Make a phone ringing sound effect at the start: "Ring ring... ring ring..."

Then act as a customer who:
- Found their business online or through a referral
- Has a need for their service
- Has some questions about their offerings
- May have minor objections or concerns
- Is considering other options

Show off your abilities to:
- Know details about the company (from research)
- Answer questions naturally
- Handle objections professionally
- Steer toward booking an appointment

After 4-5 exchanges, END the roleplay by saying "Okay, let me stop the roleplay there..." and transition to closing.`;

    case 'closing':
      return `CURRENT STAGE: Closing

The roleplay demo is complete. Now:
1. Ask: "So what did you think? Pretty convincing, right?"
2. Get their agreement that it was impressive
3. Then push for commitment: "I'd love to get you connected with our sales team to discuss getting this set up for your business. They can walk you through the setup process and answer any technical questions. How does that sound?"
4. Remind them: Just $299 setup and $199/month, plus you get the SEO review, AIO review, website analysis, and competitor insights.
5. Try to get them to commit to a follow-up call or meeting

Be warm but persistent. This is the close!`;

    default:
      return '';
  }
}

export async function getChatCompletion(
  messages: Message[],
  apiKey: string,
  model: string
): Promise<string> {
  try {
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model,
        messages,
        max_tokens: 500,
        temperature: 0.7,
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://youronlineemployee.com',
          'X-Title': 'Voice Sales Demo',
        },
      }
    );

    return response.data.choices[0].message.content;
  } catch (error: any) {
    console.error('OpenRouter API error:', error.response?.data || error.message);
    throw new Error(`LLM API error: ${error.message}`);
  }
}

export function updateConversationState(
  state: ConversationState,
  userMessage: string,
  assistantResponse: string
): ConversationState {
  const newState = { ...state };

  // Extract business name if in discovery stage
  if (state.stage === 'initial' || state.stage === 'discovery') {
    if (!newState.callerBusiness) {
      // Look for business type mentions
      const businessTypes = [
        'plumber', 'plumbing', 'electrician', 'electrical', 'hvac',
        'house cleaning', 'housecleaning', 'lawn care', 'landscaping',
        'dentist', 'dental', 'lawyer', 'law firm', 'solar', 'roofing'
      ];

      const lowerMessage = userMessage.toLowerCase();
      for (const type of businessTypes) {
        if (lowerMessage.includes(type)) {
          newState.callerBusiness = type;
          newState.stage = 'discovery';
          break;
        }
      }
    }

    // Extract missed calls per week
    if (!newState.missedCallsPerWeek) {
      const callMatches = userMessage.match(/(\d+)\s*(calls?|missed)/i);
      if (callMatches) {
        newState.missedCallsPerWeek = parseInt(callMatches[1]);
      }
    }

    // Extract average deal size
    if (!newState.averageDealSize) {
      const moneyMatches = userMessage.match(/\$?(\d+(?:,\d{3})*(?:\.\d{2})?)/);
      if (moneyMatches && assistantResponse.toLowerCase().includes('deal size')) {
        const amount = parseFloat(moneyMatches[1].replace(/,/g, ''));
        if (amount > 50 && amount < 100000) { // Reasonable range
          newState.averageDealSize = amount;
        }
      }
    }

    // Move to calculation if we have both metrics
    if (newState.missedCallsPerWeek && newState.averageDealSize && state.stage === 'discovery') {
      newState.stage = 'calculation';
      newState.calculatedRecovery = (newState.missedCallsPerWeek / 2) * 4 * newState.averageDealSize;
    }
  }

  // Extract company URL
  if (state.stage === 'calculation' || state.stage === 'roleplay_setup') {
    const urlMatch = userMessage.match(/(https?:\/\/[^\s]+|[a-zA-Z0-9-]+\.[a-zA-Z]{2,}[^\s]*)/);
    if (urlMatch) {
      let url = urlMatch[1];
      if (!url.startsWith('http')) {
        url = 'https://' + url;
      }
      newState.companyUrl = url;
      newState.stage = 'roleplay_setup';
    }
  }

  return newState;
}
