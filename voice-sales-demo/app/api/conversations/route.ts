import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get('id');

    if (conversationId) {
      // Get specific conversation with messages
      const conv = await query(
        `SELECT c.*,
          json_agg(
            json_build_object(
              'role', cm.role,
              'content', cm.content,
              'timestamp', cm.timestamp
            ) ORDER BY cm.timestamp
          ) as messages
        FROM conversations c
        LEFT JOIN conversation_messages cm ON c.id = cm.conversation_id
        WHERE c.id = $1
        GROUP BY c.id`,
        [conversationId]
      );

      if (conv.rows.length === 0) {
        return NextResponse.json(
          { error: 'Conversation not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        conversation: conv.rows[0],
      });
    } else {
      // List all conversations
      const result = await query(
        `SELECT id, session_id, started_at, ended_at, stage,
          caller_business, missed_calls_per_week, average_deal_size,
          calculated_recovery, company_url, agreed_to_sales_call, buyer_intent_score
        FROM conversations
        ORDER BY started_at DESC
        LIMIT 100`
      );

      return NextResponse.json({
        conversations: result.rows,
      });
    }
  } catch (error: any) {
    console.error('Conversations API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { conversationId, buyerIntentScore, agreedToSalesCall } = await req.json();

    if (!conversationId) {
      return NextResponse.json(
        { error: 'Conversation ID is required' },
        { status: 400 }
      );
    }

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (buyerIntentScore !== undefined) {
      updates.push(`buyer_intent_score = $${paramIndex++}`);
      values.push(buyerIntentScore);
    }

    if (agreedToSalesCall !== undefined) {
      updates.push(`agreed_to_sales_call = $${paramIndex++}`);
      values.push(agreedToSalesCall);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No updates provided' },
        { status: 400 }
      );
    }

    values.push(conversationId);

    await query(
      `UPDATE conversations SET ${updates.join(', ')} WHERE id = $${paramIndex}`,
      values
    );

    return NextResponse.json({
      success: true,
      message: 'Conversation updated',
    });
  } catch (error: any) {
    console.error('Update conversation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update conversation' },
      { status: 500 }
    );
  }
}
