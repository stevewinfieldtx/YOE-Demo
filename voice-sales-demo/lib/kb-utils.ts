import mammoth from 'mammoth';
import axios from 'axios';
import * as cheerio from 'cheerio';

export async function parseDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function fetchUrlContent(url: string): Promise<string> {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);

    // Remove script, style, and other non-content tags
    $('script, style, nav, footer, iframe').remove();

    // Get text content
    const text = $('body').text()
      .replace(/\s+/g, ' ')
      .trim();

    return text.substring(0, 5000); // Limit to 5000 chars
  } catch (error) {
    throw new Error(`Failed to fetch URL content: ${error}`);
  }
}

export async function researchCompany(companyUrl: string, llmApiKey: string, llmModel: string): Promise<string> {
  try {
    // Extract company name from URL
    const urlObj = new URL(companyUrl);
    const domain = urlObj.hostname.replace('www.', '');
    const companyName = domain.split('.')[0];

    // Use OpenRouter to research the company
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: llmModel,
        messages: [
          {
            role: 'system',
            content: 'You are a research assistant. Search the web for information about companies.'
          },
          {
            role: 'user',
            content: `Research the company at ${companyUrl} (${companyName}). Find:
1. Google Reviews - overall rating and common themes in reviews
2. Yelp Reviews - rating and customer feedback
3. Social media presence and customer sentiment
4. Key services or products they offer
5. Any notable strengths or weaknesses customers mention

Provide a comprehensive summary that would help a sales AI roleplay as a customer calling this business.`
          }
        ],
        max_tokens: 1500,
      },
      {
        headers: {
          'Authorization': `Bearer ${llmApiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data.choices[0].message.content;
  } catch (error) {
    console.error('Company research error:', error);
    throw new Error(`Failed to research company: ${error}`);
  }
}
