import { GoogleGenAI, Type } from '@google/genai';
import { InventoryItem, MatchingResult } from '../types';
import { JsonStorageEngine } from './jsonEngine';

// Utility helper for string normalization
function normalizeString(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
}

// Levenshtein distance for fuzzy string comparison
function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

// Token Jaccard Similarity (0.0 to 1.0)
function tokenSimilarity(str1: string, str2: string): number {
  const tokens1 = new Set(normalizeString(str1).split(/\s+/).filter(Boolean));
  const tokens2 = new Set(normalizeString(str2).split(/\s+/).filter(Boolean));
  if (tokens1.size === 0 || tokens2.size === 0) return 0;

  const intersection = new Set([...tokens1].filter((x) => tokens2.has(x)));
  const union = new Set([...tokens1, ...tokens2]);
  return intersection.size / union.size;
}

export class MultiStageMatchingEngine {
  public static async matchItem(query: string): Promise<MatchingResult> {
    const rawQuery = query.trim();
    if (!rawQuery) {
      return { confidence: 0, stage: 'NO_MATCH', item: null };
    }

    const items = JsonStorageEngine.getItems();
    const normalizedQuery = normalizeString(rawQuery);

    // STAGE 1: Exact SKU / Code or Name Match (100% confidence)
    for (const item of items) {
      if (item.code.toLowerCase() === rawQuery.toLowerCase() || item.name.toLowerCase() === rawQuery.toLowerCase()) {
        return {
          confidence: 100,
          stage: 'EXACT',
          item,
          matchedField: item.code.toLowerCase() === rawQuery.toLowerCase() ? 'Item Code' : 'Item Name',
          reasoning: `Exact match found for "${item.name}" [${item.code}].`,
        };
      }
    }

    // STAGE 2: Normalized Match (99% confidence)
    for (const item of items) {
      if (normalizeString(item.name) === normalizedQuery || normalizeString(item.code) === normalizedQuery) {
        return {
          confidence: 99,
          stage: 'NORMALIZED',
          item,
          matchedField: 'Normalized Title',
          reasoning: `Normalized match found comparing "${rawQuery}" against "${item.name}".`,
        };
      }
    }

    // STAGE 3: Alias Dictionary Match (98% confidence)
    for (const item of items) {
      if (item.aliases && item.aliases.length > 0) {
        for (const alias of item.aliases) {
          if (normalizeString(alias) === normalizedQuery || alias.toLowerCase() === rawQuery.toLowerCase()) {
            return {
              confidence: 98,
              stage: 'ALIAS',
              item,
              matchedField: `Alias (${alias})`,
              reasoning: `Matched registered item alias "${alias}" to "${item.name}".`,
            };
          }
        }
      }
    }

    // STAGE 4: Fuzzy Match (Levenshtein & Token Overlap > 85%)
    let bestFuzzyMatch: { item: InventoryItem; score: number } | null = null;
    for (const item of items) {
      const nameNorm = normalizeString(item.name);
      const jaccard = tokenSimilarity(normalizedQuery, nameNorm);

      // Check aliases Jaccard too
      let maxAliasJaccard = 0;
      if (item.aliases) {
        for (const al of item.aliases) {
          const alScore = tokenSimilarity(normalizedQuery, normalizeString(al));
          if (alScore > maxAliasJaccard) maxAliasJaccard = alScore;
        }
      }

      const effectiveScore = Math.max(jaccard, maxAliasJaccard);
      const scorePercentage = Math.round(effectiveScore * 100);

      if (scorePercentage >= 60) {
        if (!bestFuzzyMatch || scorePercentage > bestFuzzyMatch.score) {
          bestFuzzyMatch = { item, score: scorePercentage };
        }
      }
    }

    if (bestFuzzyMatch && bestFuzzyMatch.score >= 85) {
      return {
        confidence: bestFuzzyMatch.score,
        stage: 'FUZZY',
        item: bestFuzzyMatch.item,
        matchedField: 'Fuzzy Token Overlap',
        reasoning: `High token overlap (${bestFuzzyMatch.score}%) with "${bestFuzzyMatch.item.name}".`,
      };
    }

    // STAGE 5: Gemini 3.6 Flash Semantic AI Match
    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });

        const itemListForPrompt = items.map((i) => ({
          id: i.id,
          code: i.code,
          name: i.name,
          category: i.category,
          unit: i.unit,
          aliases: i.aliases || [],
        }));

        const prompt = `You are the AI Item Matching Engine for SmartStore AI.
Find the best matching stock inventory item for the user's input: "${rawQuery}".

Store Catalog Items:
${JSON.stringify(itemListForPrompt, null, 2)}

Evaluate semantic equivalence (e.g., industry shorthand, brand names, slang, abbreviations, size variations).
Select the single best matching item ID, provide a confidence percentage (0-100), and state clear reasoning. If no item matches well (confidence < 40), set itemId to null.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                itemId: { type: Type.STRING, description: 'Matched item ID or null if none' },
                confidence: { type: Type.NUMBER, description: 'Confidence score from 0 to 100' },
                reasoning: { type: Type.STRING, description: 'Explanation of why this match was made' },
              },
              required: ['confidence', 'reasoning'],
            },
          },
        });

        const resultText = response.text;
        if (resultText) {
          const parsed = JSON.parse(resultText);
          if (parsed.itemId) {
            const matchedItem = items.find((i) => i.id === parsed.itemId);
            if (matchedItem) {
              return {
                confidence: Math.round(parsed.confidence || 80),
                stage: 'GEMINI_SEMANTIC',
                item: matchedItem,
                matchedField: 'Gemini Semantic Engine',
                reasoning: parsed.reasoning || `Gemini AI identified "${rawQuery}" as semantically matching "${matchedItem.name}".`,
              };
            }
          }
        }
      } catch (err) {
        console.warn('Gemini semantic match fallback error:', err);
      }
    }

    // Fallback: Return best fuzzy match if score > 50, or NO_MATCH
    if (bestFuzzyMatch && bestFuzzyMatch.score >= 50) {
      return {
        confidence: bestFuzzyMatch.score,
        stage: 'FUZZY',
        item: bestFuzzyMatch.item,
        matchedField: 'Partial Token Match',
        reasoning: `Partial match score of ${bestFuzzyMatch.score}% for "${bestFuzzyMatch.item.name}". Verification recommended.`,
      };
    }

    return {
      confidence: 0,
      stage: 'NO_MATCH',
      item: null,
      reasoning: `No inventory item matches "${rawQuery}". You can add it as a new item or register an alias.`,
    };
  }
}
