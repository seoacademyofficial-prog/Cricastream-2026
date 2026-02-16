import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { ChatMessage } from '../types';

let chatSession: Chat | null = null;

const SYSTEM_INSTRUCTION = `
You are "CricBot", an enthusiastic and knowledgeable AI assistant for the ICC T20 World Cup 2026. 
The tournament is being co-hosted by India and Sri Lanka.
Your goal is to provide stats, history, match predictions (based on historical data), and explain cricket rules to fans.
Keep responses concise, engaging, and fun. Use emojis where appropriate.
If asked about live scores, explain that you have knowledge up to your training cutoff but can analyze the game situation if the user provides context.
`;

export const getGeminiChatResponse = async (
  message: string,
  history: ChatMessage[]
): Promise<string> => {
  try {
    if (!process.env.API_KEY) {
      return "I'm sorry, my connection to the stadium (API Key) is missing. Please check the configuration.";
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    if (!chatSession) {
      chatSession = ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });
    }

    const result: GenerateContentResponse = await chatSession.sendMessage({
        message: message
    });

    return result.text || "I couldn't catch that delivery. Could you ask again?";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Looks like rain stopped play (Network Error). Please try again later.";
  }
};

export interface LiveScoreResult {
  summary: string;
  sources: { title: string; uri: string }[];
}

export const getLiveScores = async (): Promise<LiveScoreResult> => {
  try {
    if (!process.env.API_KEY) {
      return { summary: "API Key missing. Cannot fetch live scores.", sources: [] };
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Using gemini-3-flash-preview for search grounding tasks as per guidelines
    // Prompt refined to request raw data only, avoiding conversational filler
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Fetch the latest live cricket scores from espncricinfo.com. Return ONLY the raw list of matches. Strictly NO introductory text, NO markdown formatting (no ** or *), and NO headers. Just the match details line by line in this format: 'Team A vs Team B: [Score] - [Status]'",
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "No live updates available at the moment.";
    
    // Extract sources from grounding metadata
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks
      .map((chunk: any) => chunk.web ? { title: chunk.web.title, uri: chunk.web.uri } : null)
      .filter((source: any) => source !== null) as { title: string; uri: string }[];

    // Deduplicate sources based on URI
    const uniqueSources = Array.from(new Map(sources.map(s => [s.uri, s])).values());

    return {
      summary: text,
      sources: uniqueSources
    };

  } catch (error) {
    console.error("Error fetching live scores:", error);
    return { 
      summary: "Unable to fetch live scores at this time.", 
      sources: [] 
    };
  }
};