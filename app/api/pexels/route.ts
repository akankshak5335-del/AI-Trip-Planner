import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

// Simple in-memory cache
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

    const apiKey = process.env.PEXELS_API_KEY;

    if (!apiKey) {
        console.error("PEXELS_API_KEY is not set");
        return NextResponse.json([]); // Return empty array for graceful fallback
    }

    try {
        const result = await axios.get("https://api.pexels.com/v1/search", {
            params: {
                query: query,
                per_page: 5,
            },
            headers: {
                Authorization: apiKey,
            },
        });

        const photos = result?.data?.photos;

        if (!photos || photos.length === 0) {
            return NextResponse.json([]);
        }

        // Return array of photo URLs for fallback support
        const photoUrls = photos
            .map((p: any) => p?.src?.large || p?.src?.medium || p?.src?.original)
            .filter(Boolean);

        if (photoUrls.length === 0) {
            return NextResponse.json([]);
        }

        // Cache the result
        cache.set(query, JSON.stringify(photoUrls));

        return NextResponse.json(photoUrls);
    } catch (e: any) {
        console.error("Pexels API error:", e?.response?.data || e?.message || e);
        return NextResponse.json([]); // Return empty array for graceful fallback
    }
}
