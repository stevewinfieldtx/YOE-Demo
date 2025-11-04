import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: 'ElevenLabs API key not configured' },
        { status: 500 }
      );
    }

    // Using a default voice ID - you can customize this
    // Rachel voice: 21m00Tcm4TlvDq8ikWAM
    const voiceId = '21m00Tcm4TlvDq8ikWAM';

    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      },
      {
        headers: {
          'Accept': 'audio/mpeg',
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        responseType: 'arraybuffer',
      }
    );

    // Return audio as base64
    const audioBase64 = Buffer.from(response.data).toString('base64');

    return NextResponse.json({
      audio: audioBase64,
    });
  } catch (error: any) {
    console.error('Voice synthesis error:', error.response?.data || error.message);
    return NextResponse.json(
      { error: error.message || 'Voice synthesis failed' },
      { status: 500 }
    );
  }
}
