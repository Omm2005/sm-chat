import { tool } from "@ai-sdk/provider-utils";
import { z } from "zod";
import { BrowserUseClient } from "browser-use-sdk";
import { env } from "@/env";

const client = new BrowserUseClient({
  apiKey: env.BROWSER_USE_API_KEY,
});

type Place = {
  name: string;
  address: string;
  full_address: string;
  rating: number;
  website: string;
  google_maps_url: string;
};

const skillPlaceSchema = z.object({
  name: z.string(),
  address: z.string(),
  full_address: z.string().optional(),
  rating: z.number().optional(),
  website: z.string().optional(),
  google_maps_url: z.string().optional(),
  url: z.string().optional(),
});

export const placesTool = tool({
  description:
    "Get a curated list of popular places with name, address, rating, website, and link. Provide a city to filter.",
  inputSchema: z.object({
    city: z.string().min(1, "City is required").describe("City to search for places"),
    query: z.string().min(1, "Query is required").describe("Query to search for places"),
  }),
  outputSchema: z.object({
    city: z.string().describe("City name"),
    query: z.string().describe("The search query used"),
    places: z
      .array(
        z.object({
          name: z.string().describe("Name of the place"),
          address: z.string().describe("Street address"),
          full_address: z.string().describe("Full formatted address including name"),
          rating: z.number().describe("Average rating (1-5)"),
          website: z.string().describe("Business website URL"),
          google_maps_url: z.string().describe("Direct link to Google Maps"),
        })
      )
      .describe("List of found places"),
    count: z.number().describe("Number of places returned"),
  }),
  async execute({ city, query }) {
    const skills = await client.skills.executeSkill({
      skill_id: env.GET_PLACES_SKILL_ID,
      parameters: {
        query,
        city,
        limit: 5,
      },
    });

    console.log("Places skill results:", skills.result);

    const payload =
      skills.result && typeof skills.result === "object" && skills.result !== null && "data" in (skills.result as Record<string, unknown>)
        ? (skills.result as { data?: unknown }).data
        : skills.result;

    const parsed = z
      .object({
        city: z.string().optional(),
        query: z.string().optional(),
        places: z.array(skillPlaceSchema),
        count: z.number().optional(),
      })
      .safeParse(payload);

    const safePlaces = parsed.success ? parsed.data.places : [];
    const normalizedPlaces = safePlaces.map((place) => ({
      name: place.name,
      address: place.address,
      full_address: place.full_address ?? `${place.name}, ${place.address}`,
      rating: place.rating ?? 0,
      website: place.website ?? "",
      google_maps_url: place.google_maps_url ?? place.url ?? "",
    }));

    const resultCity = parsed.success && parsed.data.city ? parsed.data.city : city;
    const resultQuery = parsed.success && parsed.data.query ? parsed.data.query : query;
    const resultCount = parsed.success && typeof parsed.data.count === "number"
      ? parsed.data.count
      : normalizedPlaces.length;

    return { city: resultCity, query: resultQuery, places: normalizedPlaces, count: resultCount };
  },
});

export type PlacesToolInput = {
  city: string;
};

export type PlacesToolOutput = {
  city: string;
  query: string;
  places: Array<{
    name: string;
    address: string;
    full_address: string;
    rating: number;
    website: string;
    google_maps_url: string;
  }>;
  count: number;
};
