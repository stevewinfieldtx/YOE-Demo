import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const result = await query(
      'SELECT id, type, source, created_at FROM knowledge_base ORDER BY created_at DESC'
    );

    return NextResponse.json({
      items: result.rows,
    });
  } catch (error: any) {
    console.error('List KB error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to list knowledge base' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID is required' },
        { status: 400 }
      );
    }

    await query('DELETE FROM knowledge_base WHERE id = $1', [id]);

    return NextResponse.json({
      success: true,
      message: 'Item deleted from knowledge base',
    });
  } catch (error: any) {
    console.error('Delete KB error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete item' },
      { status: 500 }
    );
  }
}
