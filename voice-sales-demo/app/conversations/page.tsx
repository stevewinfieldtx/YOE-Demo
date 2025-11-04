'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Conversation {
  id: number;
  session_id: string;
  started_at: string;
  ended_at: string | null;
  stage: string;
  caller_business: string | null;
  missed_calls_per_week: number | null;
  average_deal_size: number | null;
  calculated_recovery: number | null;
  company_url: string | null;
  agreed_to_sales_call: boolean;
  buyer_intent_score: number | null;
}

interface ConversationDetail extends Conversation {
  messages: {
    role: string;
    content: string;
    timestamp: string;
  }[];
}

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConv, setSelectedConv] = useState<ConversationDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await fetch('/api/conversations');
      const data = await response.json();
      setConversations(data.conversations || []);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadConversationDetail = async (id: number) => {
    try {
      const response = await fetch(`/api/conversations?id=${id}`);
      const data = await response.json();
      setSelectedConv(data.conversation);
    } catch (error) {
      console.error('Failed to load conversation detail:', error);
    }
  };

  const updateBuyerIntent = async (conversationId: number, score: number) => {
    try {
      const response = await fetch('/api/conversations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          buyerIntentScore: score,
        }),
      });

      if (response.ok) {
        loadConversations();
        if (selectedConv?.id === conversationId) {
          setSelectedConv({ ...selectedConv, buyer_intent_score: score });
        }
      }
    } catch (error) {
      console.error('Failed to update buyer intent:', error);
    }
  };

  const getStageColor = (stage: string) => {
    const colors: Record<string, string> = {
      initial: 'bg-gray-100 text-gray-800',
      discovery: 'bg-blue-100 text-blue-800',
      calculation: 'bg-purple-100 text-purple-800',
      roleplay_setup: 'bg-yellow-100 text-yellow-800',
      roleplay: 'bg-orange-100 text-orange-800',
      closing: 'bg-green-100 text-green-800',
    };
    return colors[stage] || 'bg-gray-100 text-gray-800';
  };

  const getIntentColor = (score: number | null) => {
    if (!score) return 'bg-gray-200 text-gray-600';
    if (score >= 8) return 'bg-green-500 text-white';
    if (score >= 5) return 'bg-yellow-500 text-white';
    return 'bg-red-500 text-white';
  };

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Conversation History</h1>
          <div className="flex gap-3">
            <Link
              href="/admin"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Admin Panel
            </Link>
            <Link
              href="/"
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
            >
              Back to Demo
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Conversations List */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-900">All Conversations</h2>
            {loading ? (
              <p className="text-gray-500 text-center py-8">Loading...</p>
            ) : conversations.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No conversations yet.</p>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => loadConversationDetail(conv.id)}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedConv?.id === conv.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-semibold text-gray-900">
                          {conv.caller_business || 'Unknown Business'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(conv.started_at).toLocaleString()}
                        </div>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStageColor(conv.stage)}`}>
                        {conv.stage.replace('_', ' ')}
                      </span>
                    </div>

                    {conv.calculated_recovery && (
                      <div className="text-sm text-green-600 font-semibold mb-2">
                        Potential: ${conv.calculated_recovery.toFixed(2)}/month
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">Buyer Intent:</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getIntentColor(conv.buyer_intent_score)}`}>
                        {conv.buyer_intent_score || 'Not rated'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conversation Detail */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Conversation Detail</h2>
            {!selectedConv ? (
              <p className="text-gray-500 text-center py-8">Select a conversation to view details</p>
            ) : (
              <div>
                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Business</div>
                    <div className="font-semibold">{selectedConv.caller_business || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Stage</div>
                    <div className="font-semibold capitalize">{selectedConv.stage.replace('_', ' ')}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Missed Calls/Week</div>
                    <div className="font-semibold">{selectedConv.missed_calls_per_week || 'N/A'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Avg Deal Size</div>
                    <div className="font-semibold">
                      {selectedConv.average_deal_size ? `$${selectedConv.average_deal_size}` : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Potential Recovery</div>
                    <div className="font-semibold text-green-600">
                      {selectedConv.calculated_recovery ? `$${selectedConv.calculated_recovery.toFixed(2)}/mo` : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Company URL</div>
                    <div className="font-semibold text-xs truncate">
                      {selectedConv.company_url || 'N/A'}
                    </div>
                  </div>
                </div>

                {/* Buyer Intent Scoring */}
                <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                  <div className="text-sm font-semibold mb-2">Rate Buyer Intent (1-10)</div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                      <button
                        key={score}
                        onClick={() => updateBuyerIntent(selectedConv.id, score)}
                        className={`w-8 h-8 rounded-lg font-semibold transition-colors ${
                          selectedConv.buyer_intent_score === score
                            ? 'bg-blue-600 text-white'
                            : 'bg-white text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Messages */}
                <div className="mb-4">
                  <div className="text-sm font-semibold mb-2">Conversation Transcript</div>
                  <div className="space-y-3 max-h-[400px] overflow-y-auto p-4 bg-gray-50 rounded-lg">
                    {selectedConv.messages && selectedConv.messages.map((msg, idx) => (
                      <div key={idx} className={`${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                        <div
                          className={`inline-block max-w-[80%] p-3 rounded-lg ${
                            msg.role === 'user'
                              ? 'bg-blue-600 text-white'
                              : 'bg-white text-gray-800 border border-gray-200'
                          }`}
                        >
                          <div className="text-xs font-semibold mb-1 opacity-70">
                            {msg.role === 'user' ? 'Customer' : 'AI Agent'}
                          </div>
                          <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                          <div className="text-xs mt-1 opacity-60">
                            {new Date(msg.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
