import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getChatCompletion, buildSystemPrompt, updateConversationState, ConversationState, Message } from '@/lib/llm-utils';
import { researchCompany } from '@/lib/kb-utils';

export async function POST(req: NextRequest) {
  try {
    const { sessionId, userMessage, conversationState } = await req.json();

    if (!sessionId || !userMessage) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    const model = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';

    if (!apiKey) {
      return NextResponse.json(
        { error: 'OpenRouter API key not configured' },
        { status: 500 }
      );
    }

    // Get or create conversation
    let conversationId: number;
    let state: ConversationState = conversationState || { stage: 'initial' };

    const existingConv = await query(
      'SELECT id, stage, caller_business, missed_calls_per_week, average_deal_size, calculated_recovery, company_url FROM conversations WHERE session_id = $1 ORDER BY started_at DESC LIMIT 1',
      [sessionId]
    );

    if (existingConv.rows.length > 0) {
      conversationId = existingConv.rows[0].id;
      // Restore state from database
      state = {
        stage: existingConv.rows[0].stage,
        callerBusiness: existingConv.rows[0].caller_business,
        missedCallsPerWeek: existingConv.rows[0].missed_calls_per_week,
        averageDealSize: existingConv.rows[0].average_deal_size ? parseFloat(existingConv.rows[0].average_deal_size) : undefined,
        calculatedRecovery: existingConv.rows[0].calculated_recovery ? parseFloat(existingConv.rows[0].calculated_recovery) : undefined,
        companyUrl: existingConv.rows[0].company_url,
      };
    } else {
      const newConv = await query(
        'INSERT INTO conversations (session_id, stage) VALUES ($1, $2) RETURNING id',
        [sessionId, 'initial']
      );
      conversationId = newConv.rows[0].id;
    }

    // Save user message
    await query(
      'INSERT INTO conversation_messages (conversation_id, role, content) VALUES ($1, $2, $3)',
      [conversationId, 'user', userMessage]
    );

    // Get knowledge base
    const kbResult = await query('SELECT content FROM knowledge_base ORDER BY created_at DESC');
    const knowledgeBase = kbResult.rows.map((row: any) => row.content);

    // Check if we need to do company research
    if (state.stage === 'roleplay_setup' && state.companyUrl && !state.roleplayResearch) {
      try {
        const research = await researchCompany(state.companyUrl, apiKey, model);
        state.roleplayResearch = research;

        // Save research to database
        await query(
          'INSERT INTO roleplay_research (conversation_id, company_url, research_data) VALUES ($1, $2, $3)',
          [conversationId, state.companyUrl, research]
        );

        // Update stage to roleplay
        state.stage = 'roleplay';
      } catch (error) {
        console.error('Research error:', error);
        // Continue without research if it fails
        state.roleplayResearch = `Company website: ${state.companyUrl}. (Research unavailable)`;
        state.stage = 'roleplay';
      }
    }

    // Get conversation history
    const historyResult = await query(
      'SELECT role, content FROM conversation_messages WHERE conversation_id = $1 ORDER BY timestamp ASC LIMIT 20',
      [conversationId]
    );

    const conversationHistory: Message[] = historyResult.rows.map((row: any) => ({
      role: row.role === 'user' ? 'user' : 'assistant',
      content: row.content,
    }));

    // Build messages for LLM
    const systemPrompt = buildSystemPrompt(knowledgeBase, state);
    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
    ];

    // Get LLM response
    const assistantResponse = await getChatCompletion(messages, apiKey, model);

    // Update conversation state
    const newState = updateConversationState(state, userMessage, assistantResponse);

    // Save assistant response
    await query(
      'INSERT INTO conversation_messages (conversation_id, role, content) VALUES ($1, $2, $3)',
      [conversationId, 'agent', assistantResponse]
    );

    // Update conversation record
    await query(
      `UPDATE conversations SET
        stage = $1,
        caller_business = $2,
        missed_calls_per_week = $3,
        average_deal_size = $4,
        calculated_recovery = $5,
        company_url = $6
      WHERE id = $7`,
      [
        newState.stage,
        newState.callerBusiness || null,
        newState.missedCallsPerWeek || null,
        newState.averageDealSize || null,
        newState.calculatedRecovery || null,
        newState.companyUrl || null,
        conversationId,
      ]
    );

    return NextResponse.json({
      response: assistantResponse,
      conversationState: newState,
    });
  } catch (error: any) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
