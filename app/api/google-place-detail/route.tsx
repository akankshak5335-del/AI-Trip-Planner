import axios from "axios";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

// Simple in-memory cache - only caches successful results
const cache = new Map<string, string>();

export async function GET(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const placeName = searchParams.get("placeName");

    if (!placeName) {
        return NextResponse.json({ error: "No place name provided" }, { status: 400 });
    }

    // Check cache first (only successful results are cached)
    const cached = cache.get(placeName);
    if (cached) {
        try {
            return NextResponse.json(JSON.parse(cached));
        } catch {
            cache.delete(placeName); // Clear corrupted cache
        }
    }

    const apiKey = process.env.GOOGLE_PLACE_API_KEY;

    if (!apiKey) {
        console.error("GOOGLE_PLACE_API_KEY is not set");
        return NextResponse.json([]); // Return empty array for graceful fallback
    }

    try {
        // Use old Places API - Text Search
        const searchUrl = "https://maps.googleapis.com/maps/api/place/textsearch/json";
        const searchResult = await axios.get(searchUrl, {
            params: {
                query: placeName,
                key: apiKey,
            }
        });

        const places = searchResult?.data?.results;
        const place = places?.[0];

        if (!place?.place_id) {
            console.log("No place found for:", placeName);
            return NextResponse.json([]);
        }

        // Use old Places API - Details (to get photos)
        const detailsUrl = "https://maps.googleapis.com/maps/api/place/details/json";
        const detailsResult = await axios.get(detailsUrl, {
            params: {
                placeid: place.place_id,
                key: apiKey,
                fields: "photos,formatted_address,name,geometry"
            }
        });

        const details = detailsResult?.data?.result;
        const photos = details?.photos;

        if (!photos || photos.length === 0) {
            return NextResponse.json([]);
        }

        // Return multiple photo reference URLs for fallback (up to 5)
        const photoUrls = photos.slice(0, 5).map((photo: any) => {
            return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=1000&maxheight=1000&photo_reference=${photo.photo_reference}&key=${apiKey}`;
        });

        // Only cache successful results - not errors
        cache.set(placeName, JSON.stringify(photoUrls));

        return NextResponse.json(photoUrls);
    } catch (e: any) {
        console.error("Google Places API error:", e?.response?.data || e?.message || e);
        return NextResponse.json([]); // Return empty array for graceful fallback
    }
}