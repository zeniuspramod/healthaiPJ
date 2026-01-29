/**
 * Robots.txt Generation
 *
 * Generates robots.txt for search engine crawlers
 * Requirement 13.4: Add robots.txt file
 */

import { MetadataRoute } from "next";
import { ServiceURLs } from "@healthai/config";

const BASE_URL = ServiceURLs.healthai.public;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/login",
          "/signup",
          "/forgot-password",
          "/reset-password",
          "/activate",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
