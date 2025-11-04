import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { parseDocx } from '@/lib/kb-utils';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'File is required' },
        { status: 400 }
      );
    }

    if (!file.name.endsWith('.docx')) {
      return NextResponse.json(
        { error: 'Only .docx files are supported' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse DOCX content
    const content = await parseDocx(buffer);

    // Save to database
    await query(
      'INSERT INTO knowledge_base (type, content, source) VALUES ($1, $2, $3)',
      ['docx', content, file.name]
    );

    return NextResponse.json({
      success: true,
      message: 'Document added to knowledge base',
    });
  } catch (error: any) {
    console.error('Upload DOCX error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: 500 }
    );
  }
}
