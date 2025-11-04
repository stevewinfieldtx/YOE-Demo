# Voice Sales Demo - AI Voice Agent for YourOnlineEmployee

An AI-powered voice-to-voice sales demo application that showcases intelligent conversation capabilities, company research, and roleplay demonstrations for small service businesses.

## Features

- **Voice-to-Voice Interaction**: Natural speech recognition and AI voice synthesis
- **Intelligent Conversation Flow**: Multi-stage conversation guiding prospects through discovery and demo
- **Dynamic Company Research**: Automated research of prospect companies using web search
- **Interactive Roleplay**: AI demonstrates capabilities by roleplaying as a customer calling the prospect's business
- **Buyer Intent Analysis**: Track and score conversations for sales follow-up
- **Knowledge Base Management**: Upload documents and URLs to customize the agent's knowledge

## Tech Stack

- **Frontend**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL
- **Voice Recognition**: Web Speech API (browser-based)
- **Voice Synthesis**: ElevenLabs
- **LLM**: OpenRouter (configurable model)
- **File Processing**: Mammoth (DOCX parsing), Cheerio (HTML parsing)

## Prerequisites

- Node.js 18 or higher
- PostgreSQL database
- OpenRouter API key
- ElevenLabs API key

## Installation

1. **Clone the repository**
   ```bash
   cd voice-sales-demo
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your API keys:
   ```
   DATABASE_URL=postgresql://user:password@localhost:5432/voice_sales_demo
   OPENROUTER_API_KEY=your_openrouter_api_key
   OPENROUTER_MODEL=openai/gpt-4o-mini
   ELEVENLABS_API_KEY=your_elevenlabs_api_key
   ```

4. **Set up the database**

   Create a PostgreSQL database, then initialize the schema by starting the app and visiting:
   ```
   http://localhost:3000/admin
   ```
   Click "Initialize Database" button

## Running the Application

### Development Mode
```bash
npm run dev
```

Visit `http://localhost:3000` to use the demo.

### Production Build
```bash
npm run build
npm start
```

## Deployment

### Railway

1. Create a new project on Railway
2. Add PostgreSQL database addon
3. Add environment variables:
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_MODEL`
   - `ELEVENLABS_API_KEY`
   - `DATABASE_URL` (automatically set by Railway)
4. Deploy from GitHub or using Railway CLI

### Render

1. Create a new Web Service on Render
2. Create a PostgreSQL database
3. Set environment variables:
   - `OPENROUTER_API_KEY`
   - `OPENROUTER_MODEL`
   - `ELEVENLABS_API_KEY`
   - `DATABASE_URL` (from your Render PostgreSQL)
   - `NODE_ENV=production`
4. Set build command: `npm install && npm run build`
5. Set start command: `npm start`

## Usage Guide

### Main Demo Interface (`/`)

1. Click "Start Conversation" to begin
2. Click the microphone button and speak your responses
3. The AI agent will guide you through:
   - Business discovery
   - Calculating missed revenue opportunity
   - Company research
   - Interactive roleplay demonstration
   - Closing for sales follow-up

### Admin Panel (`/admin`)

- **Initialize Database**: Set up database tables (first-time setup)
- **Add URLs**: Add company knowledge base URLs
- **Upload DOCX**: Upload knowledge base documents
- **Manage KB Items**: View and delete knowledge base entries

### Conversation History (`/conversations`)

- View all conversations with key metrics
- Click on conversations to see full transcripts
- Rate buyer intent (1-10 scale) for sales follow-up prioritization
- Track conversion metrics:
  - Business type
  - Missed calls per week
  - Average deal size
  - Calculated recovery potential
  - Company URL (from roleplay)

## Conversation Flow

The AI agent follows this intelligent conversation flow:

1. **Initial** - Welcomes the prospect and asks about their business
2. **Discovery** - Learns about their business, challenges, and gathers metrics:
   - Missed calls per week
   - Average deal size
3. **Calculation** - Calculates potential monthly revenue recovery
4. **Roleplay Setup** - Gets company URL and researches the business
5. **Roleplay** - Demonstrates capabilities by acting as a customer calling their business
6. **Closing** - Asks for commitment to speak with sales team

## API Endpoints

### Chat
- `POST /api/chat` - Process user message and get AI response

### Voice
- `POST /api/voice/synthesize` - Convert text to speech

### Knowledge Base
- `POST /api/kb/add-url` - Add URL to knowledge base
- `POST /api/kb/upload-docx` - Upload DOCX document
- `GET /api/kb/list` - List all KB items
- `DELETE /api/kb/list?id={id}` - Delete KB item

### Conversations
- `GET /api/conversations` - List all conversations
- `GET /api/conversations?id={id}` - Get specific conversation
- `PATCH /api/conversations` - Update conversation (buyer intent, etc.)

### Database
- `POST /api/init-db` - Initialize database tables

## Configuration

### Changing the AI Voice

Edit `/app/api/voice/synthesize/route.ts` and change the `voiceId` variable:

```typescript
const voiceId = '21m00Tcm4TlvDq8ikWAM'; // Rachel voice
```

Browse available voices at [ElevenLabs Voice Library](https://elevenlabs.io/voice-library).

### Changing the LLM Model

Set the `OPENROUTER_MODEL` environment variable to any model from [OpenRouter](https://openrouter.ai/models):

```
OPENROUTER_MODEL=anthropic/claude-3-sonnet
OPENROUTER_MODEL=openai/gpt-4-turbo
OPENROUTER_MODEL=google/gemini-pro
```

### Customizing Conversation Prompts

Edit `/lib/llm-utils.ts` to modify:
- System prompts for each conversation stage
- Conversation state transitions
- Metric extraction logic

## Pricing

**Product Pricing** (mentioned by AI agent):
- Setup: $299
- Monthly: $199/month
- Includes: Traditional SEO review, AIO review, website analysis, competitor comparisons

## Browser Compatibility

Voice recognition requires a WebKit-based browser (Chrome, Edge, Safari) that supports the Web Speech API.

## Troubleshooting

### Speech recognition not working
- Ensure you're using Chrome, Edge, or Safari
- Grant microphone permissions when prompted
- Check browser console for errors

### Voice synthesis fails
- Verify ElevenLabs API key is correct
- Check API usage/quota at ElevenLabs dashboard
- Review API logs in browser console

### Database connection errors
- Verify PostgreSQL is running
- Check DATABASE_URL format is correct
- Ensure database exists and is accessible

### Company research fails
- Verify OpenRouter API key is valid
- Check OpenRouter account has credits
- Review model compatibility for web search features

## License

MIT

## Support

For issues and questions, please open an issue on the GitHub repository.
