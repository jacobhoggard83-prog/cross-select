
import { GoogleGenAI, Type } from "@google/genai";
import { Member, Team, DailyChallenge } from "../types";

// Always use process.env.API_KEY directly as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateSmartTeams = async (members: Member[], teamCount: number): Promise<Team[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Organize these office members into exactly ${teamCount} crossword teams. 
    
    CRITICAL RULES:
    1. Every team MUST have between 2 and 4 members. Do not create teams with 1 person or more than 4 people.
    2. Every participating member provided below MUST be assigned to exactly one team.
    3. Generate a creative, punny crossword-themed name and motto for each team.
    4. Generate a unique hex color code that represents the team's personality.
    5. Return the result as a JSON array of team objects.
    
    Members: ${JSON.stringify(members.map(m => ({ id: m.id, name: m.name })))}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            motto: { type: Type.STRING },
            hexColor: { type: Type.STRING },
            memberIds: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            }
          },
          required: ["id", "name", "motto", "hexColor", "memberIds"]
        }
      }
    }
  });

  // Accessing text as a property, not a method, and trimming for JSON parsing
  const rawTeams = JSON.parse(response.text?.trim() || '[]');
  
  return rawTeams.map((rt: any) => ({
    id: rt.id,
    name: rt.name,
    motto: rt.motto,
    hexColor: rt.hexColor,
    members: members.filter(m => rt.memberIds.includes(m.id))
  }));
};

export const getDailyChallenge = async (): Promise<DailyChallenge> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: "Generate a fun crossword-style daily challenge: one clue, the length of the answer, a helpful hint, and a category.",
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          clue: { type: Type.STRING },
          answerLength: { type: Type.NUMBER },
          hint: { type: Type.STRING },
          category: { type: Type.STRING }
        },
        required: ["clue", "answerLength", "hint", "category"]
      }
    }
  });

  // Accessing text as a property
  return JSON.parse(response.text?.trim() || '{}');
};