'use client';

import { useState, useEffect, useRef } from 'react';
import { ConversationState } from '@/lib/llm-utils';

export default function Home() {
  const [sessionId] = useState(() => `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'agent'; content: string }[]>([]);
  const [conversationState, setConversationState] = useState<ConversationState>({ stage: 'initial' });
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Initialize speech recognition
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setTranscript(transcript);
        handleUserMessage(transcript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setError(`Speech recognition error: ${event.error}`);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setError(null);
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleUserMessage = async (message: string) => {
    // Add user message to chat
    setMessages(prev => [...prev, { role: 'user', content: message }]);

    try {
      // Send to backend
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          userMessage: message,
          conversationState,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response');
      }

      // Add agent response to chat
      setMessages(prev => [...prev, { role: 'agent', content: data.response }]);
      setConversationState(data.conversationState);

      // Synthesize and play voice
      await speakText(data.response);
    } catch (err: any) {
      console.error('Error:', err);
      setError(err.message);
    }
  };

  const speakText = async (text: string) => {
    setIsSpeaking(true);

    try {
      const response = await fetch('/api/voice/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to synthesize voice');
      }

      // Play audio
      const audio = new Audio(`data:audio/mpeg;base64,${data.audio}`);
      audioRef.current = audio;

      audio.onended = () => {
        setIsSpeaking(false);
      };

      await audio.play();
    } catch (err: any) {
      console.error('Voice synthesis error:', err);
      setError(err.message);
      setIsSpeaking(false);
    }
  };

  const handleStartConversation = () => {
    const greeting = "Hi there! Thanks for your interest in YourOnlineEmployee. I'd love to learn more about your business. What kind of service do you provide?";
    setMessages([{ role: 'agent', content: greeting }]);
    setConversationState({ stage: 'initial' });
    speakText(greeting);
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6">
            <h1 className="text-3xl font-bold mb-2">YourOnlineEmployee</h1>
            <p className="text-blue-100">AI Voice Sales Demo</p>
          </div>

          {/* Chat Messages */}
          <div className="h-[500px] overflow-y-auto p-6 bg-gray-50">
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 mt-20">
                <div className="mb-6">
                  <svg className="w-24 h-24 mx-auto text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold mb-2">Ready to start?</h2>
                <p className="mb-6">Click the button below to begin your conversation with our AI sales agent.</p>
                <button
                  onClick={handleStartConversation}
                  className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  Start Conversation
                </button>
              </div>
            ) : (
              <>
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`mb-4 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-4 rounded-lg ${
                        msg.role === 'user'
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-gray-800 shadow-md'
                      }`}
                    >
                      <div className="text-xs font-semibold mb-1 opacity-70">
                        {msg.role === 'user' ? 'You' : 'AI Agent'}
                      </div>
                      <div className="whitespace-pre-wrap">{msg.content}</div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Controls */}
          <div className="border-t bg-white p-6">
            {/* Status Indicators */}
            <div className="flex justify-center gap-4 mb-4">
              {isSpeaking && (
                <div className="flex items-center gap-2 text-green-600">
                  <div className="w-3 h-3 bg-green-600 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">AI Speaking...</span>
                </div>
              )}
              {isListening && (
                <div className="flex items-center gap-2 text-blue-600">
                  <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">Listening...</span>
                </div>
              )}
            </div>

            {/* Microphone Button */}
            {messages.length > 0 && (
              <div className="flex justify-center">
                <button
                  onClick={isListening ? stopListening : startListening}
                  disabled={isSpeaking}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                    isListening
                      ? 'bg-red-600 hover:bg-red-700 scale-110'
                      : isSpeaking
                      ? 'bg-gray-300 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700'
                  } text-white shadow-lg`}
                >
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                </button>
              </div>
            )}

            {/* Current transcript */}
            {transcript && (
              <div className="mt-4 p-3 bg-gray-100 rounded-lg text-sm text-gray-700">
                <span className="font-semibold">Last heard:</span> {transcript}
              </div>
            )}

            {/* Error display */}
            {error && (
              <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded-lg text-sm text-red-700">
                <span className="font-semibold">Error:</span> {error}
              </div>
            )}

            {/* Stage indicator */}
            {conversationState.stage && messages.length > 0 && (
              <div className="mt-4 text-center text-xs text-gray-500">
                Stage: <span className="font-semibold capitalize">{conversationState.stage.replace('_', ' ')}</span>
                {conversationState.calculatedRecovery && (
                  <span className="ml-4">
                    Potential Recovery: <span className="font-semibold text-green-600">
                      ${conversationState.calculatedRecovery.toFixed(2)}/month
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-6 bg-white rounded-lg shadow-lg p-4 text-sm text-gray-600">
          <p className="font-semibold mb-2">How to use:</p>
          <ol className="list-decimal list-inside space-y-1">
            <li>Click "Start Conversation" to begin</li>
            <li>Click the microphone button to speak</li>
            <li>Answer the AI agent's questions naturally</li>
            <li>The AI will guide you through a demo of the service</li>
          </ol>
        </div>
      </div>
    </main>
  );
}
