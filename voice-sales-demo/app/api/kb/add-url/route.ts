import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { fetchUrlContent } from '@/lib/kb-utils';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Fetch and parse URL content
    const content = await fetchUrlContent(url);

    // Save to database
    await query(
      'INSERT INTO knowledge_base (type, content, source) VALUES ($1, $2, $3)',
      ['url', content, url]
    );

    return NextResponse.json({
      success: true,
      message: 'URL added to knowledge base',
    });
  } catch (error: any) {
    console.error('Add URL error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to add URL' },
      { status: 500 }
    );
  }
}
