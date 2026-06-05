import {NextRequest, NextResponse} from 'next/server'

import OpenAI from "openai"
import arcjet, { tokenBucket} from "@arcjet/next"
import { auth } from '@clerk/nextjs/server'

type Hotel = { hotel_name: string; price_per_night: string }

function parsePrice(priceStr?: string | number | null): number {
  if (!priceStr) {
    console.log('[trip-generation] parsePrice fallback used - no price provided');
    return 0;
  }
  if (typeof priceStr === 'number') {
    return priceStr;
  }
  if (typeof priceStr !== 'string') {
    console.log('[trip-generation] parsePrice fallback used - invalid type');
    return 0;
  }
  const match = priceStr.match(/[\d,.]+/);
  return match ? parseFloat(match[0].replace(/,/g, '')) : 0;
}

function validateBudget(hotels: Hotel[], budget: string): { valid: boolean; offendingHotels: string[] } {
  const BUDGET_RANGES: Record<string, { min: number; max: number }> = {
    low: { min: 0, max: 100 },
    medium: { min: 100, max: 250 },
    high: { min: 250, max: Infinity }
  }
  const range = BUDGET_RANGES[budget.toLowerCase()] ?? BUDGET_RANGES.medium
  const offendingHotels: string[] = [];
  for (const h of hotels) {
    try {
      // Safely skip hotels with missing/invalid name or price
      if (!h?.hotel_name || h.hotel_name === 'undefined' || h.hotel_name === 'null') {
        console.log('[trip-generation] invalid hotel skipped - missing name:', h?.hotel_name);
        continue;
      }
      const price = parsePrice(h.price_per_night);
      if (price < range.min || price > range.max) {
        offendingHotels.push(h.hotel_name);
      }
    } catch (e) {
      console.warn('[trip-generation] validateBudget recovered from error for hotel:', h?.hotel_name, e);
      continue;
    }
  }
  return { valid: offendingHotels.length === 0, offendingHotels };
}
const openaiClient = new OpenAI({
  baseURL:"https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY,
})

const aj = arcjet({
  key: process.env.ARCJET_KEY!,
  rules: [
    tokenBucket({
      mode: "LIVE",
      characteristics: ["userId"],
      refillRate: 5,
      interval: 86400,
      capacity: 5,
    }),
  ],
});

const PROMPT = `Follow this EXACT sequence - output only the corresponding JSON:

Step 1 (no destination): {"resp":"Where do you want to go?","ui":null}
Step 2 (no origin): {"resp":"Where will you be departing from?","ui":null}
Step 3 (no group_size): {"resp":"How many people are traveling?","ui":"groupSize"}
Step 4 (no budget): {"resp":"What is your budget?","ui":"budget"}
Step 5 (no dates): {"resp":"When do you want to travel?","ui":"tripDuration"}
Step 6 (user clicked Confirm): {"resp":"Trip confirmed! Click below to see your itinerary.","ui":"final"}

TRACKING RULE:
- Review previous messages to determine what's already been provided
- If destination was mentioned or selected in prior messages → SKIP Step 1
- If origin was provided → SKIP Step 2
- If group_size was provided → SKIP Step 3
- If budget was provided → SKIP Step 4
- If dates were selected → SKIP Step 5, go to Step 6

RULES:
- Output ONLY the JSON line above that matches current step (based on what's missing)
- Output NOTHING else - no text, no explanation, no markdown
- ui value must be EXACTLY: null, "groupSize", "budget", "tripDuration", or "final"
- Do not add, remove, or modify any fields`
const FINAL_PROMPT = `Generate travel plan JSON. Return ONLY compact valid JSON. No markdown. No explanations.

User selected: destination, origin, budget, group_size, travel dates.

Schema:
{"trip_plan":{"destination":"","duration":"from DATE to DATE - N days","origin":"","startDate":"YYYY-MM-DD","endDate":"YYYY-MM-DD","budget":"Low|Medium|High","group_size":"","category":"","hotels":[{"hotel_name":"","hotel_address":"","price_per_night":"","hotel_image_url":"","geo_coordinates":{"latitude":0,"longitude":0},"rating":0,"description":""}],"itinerary":[{"day":1,"day_plan":"","best_time_to_visit_day":"","activities":[{"place_name":"","place_details":"","place_image_url":"","geo_coordinates":{"latitude":0,"longitude":0},"place_address":"","ticket_pricing":"","time_travel_each_location":"","best_time_to_visit":""}]}]}}

Rules:
- EXACTLY 4 hotels
- EXACTLY 2 activities per day
- ALL days from startDate to endDate
- Keep place_details under 20 words
- Keep descriptions under 20 words
- Always use numeric geo_coordinates`

export async function POST(req:NextRequest) {
    const {messages, isFinal} = await req.json();
    const {userId, has} = await auth();
    const hasPremiumAccess = has({ plan: 'monthly' })

    const decision = await aj.protect(req, { userId: userId ?? '', requested: isFinal ? 5 : 0 });
    console.log("hasPremiumAccess", hasPremiumAccess);
    if(decision.isDenied() && decision.reason?.type === 'RATE_LIMIT' && !hasPremiumAccess){
      return NextResponse.json({
        resp: 'Your free trial has expired. Please upgrade to continue using the service.',
        ui: 'limit'
      })
    }

    try{
     const controller = new AbortController();
     const timeoutId = setTimeout(() => controller.abort(), 120_000);
     let completion;
     try {
       completion = await openaiClient.chat.completions.create({
        model: "openai/gpt-oss-120b:free",
        max_tokens: 4000,
        messages: [
            {
                role:'system',
                content: isFinal?FINAL_PROMPT : PROMPT
            },
          ...messages.map((m: { role: string; content: string }) => ({ role: m.role, content: m.content }))
        ],
      }, { signal: controller.signal as any });
     } finally {
       clearTimeout(timeoutId);
     }
  console.log("AI response:", completion.choices[0].message);

  // Robust JSON extraction with multiple fallback strategies
  const extractJsonObject = (text: string): string | null => {
    // Strategy 1: Brace depth matching (most reliable for nested JSON)
    let depth = 0;
    let start = -1;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') {
        if (depth === 0) start = i;
        depth++;
      } else if (text[i] === '}') {
        depth--;
        if (depth === 0 && start !== -1) {
          return text.slice(start, i + 1);
        }
      }
    }
    return null;
  }

  // Strategy 2: Extract "trip_plan": {...} specifically using brace counting
  const extractTripPlan = (text: string): string | null => {
    const tripPlanIndex = text.indexOf('"trip_plan"');
    if (tripPlanIndex === -1) return null;
    const afterLabel = text.slice(tripPlanIndex);
    const braceStart = afterLabel.indexOf('{');
    if (braceStart === -1) return null;
    let depth = 0;
    for (let i = braceStart; i < afterLabel.length; i++) {
      if (afterLabel[i] === '{') depth++;
      else if (afterLabel[i] === '}') {
        depth--;
        if (depth === 0) return afterLabel.slice(braceStart, i + 1);
      }
    }
    return null;
  }

  // Strategy 3: Find first {...} block
  const findFirstJsonBlock = (text: string): string | null => {
    const match = text.match(/\{[\s\S]*\}/);
    return match ? match[0] : null;
  }

  let parsed: Record<string, unknown> = {};
  let rawContent = completion.choices[0].message?.content ?? '';

  console.log('[AI RAW]', rawContent.slice(0, 500));
  console.log('[aimodel] rawContent length:', rawContent.length);

  // Strip markdown code blocks if present
  const stripMarkdown = (text: string): string => {
    return text.replace(/```json\s*([\s\S]*?)\s*```/g, '$1').replace(/```\s*([\s\S]*?)\s*```/g, '$1').trim();
  };
  rawContent = stripMarkdown(rawContent);

  // JSON Repair Layer - fix common GPT JSON malformations
  const repairJson = (text: string): string => {
    let repaired = text
      .replace(/long\s+"/g, '"')
      .replace(/,\s*}/g, '}')
      .replace(/,\s*]/g, ']')
      .replace(/'/g, '"')
      .replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
    return repaired;
  };

  const tryParse = (jsonStr: string): Record<string, unknown> | null => {
    try {
      return JSON.parse(jsonStr) as Record<string, unknown>;
    } catch {
      return null;
    }
  };

  // ========================================
  // DETECT trip_plan ANYWHERE IN RESPONSE
  // ========================================
  if (rawContent.includes('"trip_plan"')) {
    console.log('[aimodel] trip_plan detected in raw content');

    // Strategy 1: Extract outer JSON via brace-depth
    let depth = 0;
    let start = -1;
    for (let i = 0; i < rawContent.length; i++) {
      if (rawContent[i] === '{') {
        if (depth === 0) start = i;
        depth++;
      } else if (rawContent[i] === '}') {
        depth--;
        if (depth === 0 && start !== -1) {
          const candidate = rawContent.slice(start, i + 1);
          const repaired = repairJson(candidate);
          const result = tryParse(repaired);
          if (result) {
            console.log('[aimodel] JSON extracted via brace-depth');
            parsed = result;
            break;
          }
        }
      }
    }

    // Strategy 2: If no parsed object yet, try trip_plan extraction specifically
    if (Object.keys(parsed).length === 0 || !parsed.trip_plan) {
      const tripPlanIndex = rawContent.indexOf('"trip_plan"');
      const afterLabel = rawContent.slice(tripPlanIndex);
      const braceStart = afterLabel.indexOf('{');
      if (braceStart !== -1) {
        let depth = 0;
        let end = -1;
        for (let i = braceStart; i < afterLabel.length; i++) {
          if (afterLabel[i] === '{') depth++;
          else if (afterLabel[i] === '}') {
            depth--;
            if (depth === 0) { end = i; break; }
          }
        }
        if (end !== -1) {
          const candidate = afterLabel.slice(braceStart, end + 1);
          const repaired = repairJson(candidate);
          const result = tryParse(candidate);
          if (result) {
            console.log('[aimodel] trip_plan extracted via dedicated extraction');
            parsed.trip_plan = result;
          }
        }
      }
    }
  }

  // ========================================
  // HANDLE resp containing trip_plan JSON
  // ========================================
  if (!parsed.trip_plan && parsed.resp && typeof parsed.resp === 'string') {
    const respStr = parsed.resp as string;
    if (respStr.includes('"trip_plan"')) {
      console.log('[aimodel] trip_plan found inside resp - extracting');
      // Try to find trip_plan JSON inside resp string
      const tripPlanMatch = respStr.match(/"trip_plan"\s*:\s*(\{[\s\S]*?\})\s*[,}]/);
      if (tripPlanMatch) {
        const repaired = repairJson(tripPlanMatch[1]);
        const result = tryParse(repaired);
        if (result) {
          parsed.trip_plan = result;
          console.log('[aimodel] trip_plan extracted from resp string');
        }
      }
      // Also try brace matching on resp
      if (!parsed.trip_plan) {
        let depth = 0;
        let start = -1;
        for (let i = 0; i < respStr.length; i++) {
          if (respStr[i] === '{') {
            if (depth === 0) start = i;
            depth++;
          } else if (respStr[i] === '}') {
            depth--;
            if (depth === 0 && start !== -1) {
              const candidate = respStr.slice(start, i + 1);
              const repaired = repairJson(candidate);
              const result = tryParse(repaired);
              if (result && result.trip_plan) {
                parsed.trip_plan = result.trip_plan;
                console.log('[aimodel] trip_plan extracted from resp via brace matching');
                break;
              }
            }
          }
        }
      }
      // Clear resp since we extracted trip_plan
      if (parsed.trip_plan) {
        delete parsed.resp;
      }
    }
  }

  // ========================================
  // FALLBACK: Try to extract any valid JSON
  // ========================================
  if (Object.keys(parsed).length === 0) {
    let depth = 0;
    let start = -1;
    for (let i = 0; i < rawContent.length; i++) {
      if (rawContent[i] === '{') {
        if (depth === 0) start = i;
        depth++;
      } else if (rawContent[i] === '}') {
        depth--;
        if (depth === 0 && start !== -1) {
          const candidate = rawContent.slice(start, i + 1);
          const repaired = repairJson(candidate);
          const result = tryParse(repaired);
          if (result) {
            console.log('[aimodel] JSON extracted via fallback brace-depth');
            parsed = result;
            break;
          }
        }
      }
    }
  }

  // ========================================
  // VALIDATE JSON BEFORE RETURNING
  // ========================================
  if (Object.keys(parsed).length === 0) {
    console.warn('[aimodel] no valid JSON found - returning error response');
    return NextResponse.json({
      resp: 'Trip generation failed. Please try again.',
      ui: null
    });
  }

  // ========================================
  // FORCE ui="final" IF trip_plan EXISTS
  // ========================================
  console.log('[PARSED UI]', parsed.ui);
  console.log('[TRIP PLAN DETECTED]', !!parsed.trip_plan);

  if (parsed.trip_plan) {
    // FORCE ui to "final" - never allow budget/tripDuration/etc when trip_plan exists
    console.log('[aimodel] FORCE ui="final" (trip_plan exists, was:', parsed.ui, ')');
    parsed.ui = 'final';
  }

  // Normalize ui field - fix cases where AI outputs "null" as string instead of JSON null
  if (parsed.ui === 'null' || parsed.ui === 'undefined') {
    console.log('[aimodel] fixing ui field - string to actual null');
    parsed.ui = null;
  }

  // Ensure ui is proper string or null for UI components
  if (parsed.ui !== null && typeof parsed.ui !== 'string') {
    console.log('[aimodel] unexpected ui type, setting to null');
    parsed.ui = null;
  }

  // ========================================
  // VALIDATE AND RETURN RESPONSE
  // ========================================
  if (parsed.trip_plan) {
    const tp = parsed.trip_plan as Record<string, unknown>;
    console.log('[aimodel] trip_plan has hotels?', Array.isArray(tp.hotels), 'count:', (tp.hotels as unknown[])?.length);
    console.log('[aimodel] trip_plan has itinerary?', Array.isArray(tp.itinerary), 'count:', (tp.itinerary as unknown[])?.length);
  }

  if (parsed.trip_plan) {
    const tripPlan = parsed.trip_plan as Record<string, unknown>;
    const requiredFields = ['origin', 'destination', 'group_size', 'budget', 'startDate', 'endDate'];
    const missingFields = requiredFields.filter(f => !tripPlan[f]);

    if (missingFields.length > 0) {
      console.warn('[aimodel] trip_plan missing fields:', missingFields, '— allowing partial data through');
      // Don't force tripDuration - allow partial trip_plan to continue
      // The frontend can handle missing fields gracefully
    }

    // Safely run budget validation - never crash the pipeline
    try {
      const { valid, offendingHotels } = validateBudget(
        tripPlan.hotels as Hotel[] ?? [],
        tripPlan.budget as string ?? 'medium'
      )
      if (!valid) {
        parsed.budget_warning = `These hotels may not match your "${tripPlan.budget}" budget: ${offendingHotels.join(', ')}. Consider regenerating.`
      }
    } catch (e) {
      console.warn('[aimodel] validateBudget recovered from error:', e);
      // Continue anyway - budget mismatch is not fatal
    }

    console.log('[trip-generation] FINAL_PROMPT completed successfully');
    console.log('[aimodel] trip_plan: hotels:', (tripPlan.hotels as Hotel[] ?? [])?.length, 'itinerary days:', (tripPlan.itinerary as unknown[])?.length);
  }
  return NextResponse.json(parsed)
}
catch(e: unknown){
    const message = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
    console.error('[aimodel] API error:', e);
    return NextResponse.json({
      resp: message,
      ui: null
    });
}
}
