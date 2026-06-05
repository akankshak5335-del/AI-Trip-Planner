import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

// Simple in-memory cache to avoid hitting rate limits
const cache = new Map<string, string>();
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

export async function GET(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const query = searchParams.get("query");

    if (!query) {
        return NextResponse.json({ error: "No query provided" }, { status: 400 });
    }

    // Check cache first
    const cached = cache.get(query);
    if (cached) {
        return NextResponse.json(JSON.parse(cached));
    }

    const apiKey = process.env.UNSPLASH_ACCESS_KEY;

    if (!apiKey) {
        console.error("UNSPLASH_ACCESS_KEY is not set");
        return NextResponse.json([]); // Return empty array instead of error for graceful fallback
    }

    try {
        const result = await axios.get("https://api.unsplash.com/search/photos", {
            params: {
                query: query,
                per_page: 5,
            },
            headers: {
                Authorization: `Client-ID ${apiKey}`,
            },
        });

        const photos = result?.data?.results;

        if (!photos || photos.length === 0) {
            return NextResponse.json([]);
        }

        // Return all found photo URLs for fallback support
        const photoUrls = photos
            .map((p: any) => p.urls?.regular)
            .filter(Boolean);

        if (photoUrls.length === 0) {
            return NextResponse.json([]);
        }

        // Cache all URLs as JSON array
        cache.set(query, JSON.stringify(photoUrls));

        return NextResponse.json(photoUrls);
    } catch (e: any) {
        // Handle rate limiting (429 errors)
        if (e?.response?.status === 429) {
            console.error("Unsplash API rate limit exceeded");
        } else {
            console.error("Unsplash API error:", e?.response?.data || e?.message || e);
        }
        return NextResponse.json([]); // Return empty array for graceful fallback
    }
}
