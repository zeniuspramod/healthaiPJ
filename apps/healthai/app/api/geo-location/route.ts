/**
 * Geo-location API Route
 *
 * Detects user's country based on IP address
 * Uses Cloudflare headers or other geo-location services
 */

import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // Try Cloudflare headers first (if deployed on Cloudflare)
    const cfCountry = request.headers.get("cf-ipcountry");
    if (cfCountry) {
      return NextResponse.json({
        country: cfCountry,
        source: "cloudflare",
      });
    }

    // Try X-Forwarded-For header
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : null;

    // If we have an IP, we could call an external geo-location service
    // For now, we'll use a simple fallback
    if (ip) {
      // You can integrate with services like:
      // - ipapi.co
      // - ip-api.com
      // - ipgeolocation.io

      // Example with ip-api.com (free tier)
      try {
        const geoResponse = await fetch(
          `http://ip-api.com/json/${ip}?fields=countryCode`,
        );
        if (geoResponse.ok) {
          const geoData = await geoResponse.json();
          return NextResponse.json({
            country: geoData.countryCode,
            source: "ip-api",
          });
        }
      } catch (error) {
        console.error("Geo-location service error:", error);
      }
    }

    // Fallback: Return null and let client-side detection handle it
    return NextResponse.json({
      country: null,
      source: "fallback",
    });
  } catch (error) {
    console.error("Geo-location detection error:", error);
    return NextResponse.json(
      { error: "Failed to detect location" },
      { status: 500 },
    );
  }
}
