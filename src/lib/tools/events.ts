import { tool } from "@ai-sdk/provider-utils";
import { z } from "zod";
import { BrowserUseClient } from "browser-use-sdk";
import { env } from "@/env";

const client = new BrowserUseClient({ apiKey: env.BROWSER_USE_API_KEY });

type StaticVenue = {
  name: string;
  city: string;
  region: string;
  country: string;
  address: string;
  latitude: string;
  longitude: string;
};

function buildGoogleMapsUrl(venue: Pick<StaticVenue, "name" | "address" | "city">) {
  const query = `${venue.name} ${venue.address} ${venue.city}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function normalizeDateTime(input: { date?: string; time?: string }) {
  const date = (input.date ?? "").trim();
  const time = (input.time ?? "").trim();

  const iso = date.includes("T") ? date : time.includes("T") ? time : "";
  if (iso) {
    const [d, rest] = iso.split("T");
    const t = (rest ?? "").replace(/Z$/, "").split(".")[0] ?? "";
    return {
      start_date: d ?? "",
      start_time: t ? (t.length === 5 ? `${t}:00` : t) : "",
    };
  }

  return {
    start_date: date,
    start_time: time ? (time.length === 5 ? `${time}:00` : time) : "",
  };
}

function coerceBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    if (["true", "yes", "y", "1"].includes(v)) return true;
    if (["false", "no", "n", "0"].includes(v)) return false;
  }
  return undefined;
}

function normalizePrice(raw: unknown): string {
  if (raw === null || raw === undefined) return "";

  if (typeof raw === "string") return raw.trim();
  if (typeof raw === "number") return raw === 0 ? "Free" : `$${raw}`;

  if (Array.isArray(raw)) {
    return raw
      .map((value) => normalizePrice(value))
      .filter(Boolean)
      .slice(0, 2)
      .join(" - ");
  }

  if (typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const display =
      obj.display ?? obj.display_price ?? obj.price ?? obj.cost ?? obj.text ?? obj.amount;
    const displayString = normalizePrice(display);
    if (displayString) return displayString;

    const currency = typeof obj.currency === "string" ? obj.currency.trim() : "$";
    const min = obj.min ?? obj.minimum ?? obj.low;
    const max = obj.max ?? obj.maximum ?? obj.high;
    if (typeof min === "number" && typeof max === "number") return `${currency}${min}–${currency}${max}`;
    if (typeof min === "number") return `${currency}${min}+`;
  }

  return "";
}

const skillVenueSchema = z.object({
  name: z.coerce.string().optional(),
  city: z.coerce.string().optional(),
  region: z.coerce.string().optional(),
  country: z.coerce.string().optional(),
  address: z.coerce.string().optional(),
  latitude: z.coerce.string().optional(),
  longitude: z.coerce.string().optional(),
});

const skillEventSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((v) => String(v)),
  name: z.coerce.string(),
  url: z.coerce.string().optional(),
  start_date: z.coerce.string().optional(),
  start_time: z.coerce.string().optional(),
  end_date: z.coerce.string().optional(),
  timezone: z.coerce.string().optional(),
  is_online: z.any().optional(),
  is_free: z.any().optional(),
  is_sold_out: z.any().optional(),
  price: z.any().optional(),
  venue: skillVenueSchema.optional(),
  image_url: z.coerce.string().optional(),
  summary: z.coerce.string().optional(),
  tags: z.array(z.string()).optional(),
});

const eventVenueSchema = z.object({
  name: z.string(),
  city: z.string(),
  region: z.string(),
  country: z.string(),
  address: z.string(),
  latitude: z.string(),
  longitude: z.string(),
  google_maps_url: z.string(),
});

const eventSchema = z.object({
  id: z.string().describe("Event ID"),
  name: z.string().describe("Event title"),
  url: z.string().describe("Event URL on Eventbrite"),
  start_date: z.string().describe("Start date (YYYY-MM-DD)"),
  start_time: z.string().describe("Start time (HH:MM:SS)"),
  end_date: z.string().describe("End date (YYYY-MM-DD)"),
  timezone: z.string().describe("Event timezone"),
  is_online: z.boolean().describe("Whether the event is online"),
  is_free: z.boolean().describe("Whether the event is free"),
  is_sold_out: z.boolean().describe("Whether the event is sold out"),
  price: z.string().describe("Ticket price or 'Free'"),
  venue: eventVenueSchema,
  image_url: z.string().describe("Event image URL"),
  summary: z.string().describe("Event summary/description"),
});

const eventsToolOutputSchema = z.object({
  city: z.string().describe("The resolved city name from Eventbrite"),
  place_id: z.string().describe("Eventbrite place ID for the city"),
  event_type: z.string().describe("The event type filter used"),
  events: z.array(eventSchema),
  count: z.number().describe("Number of events returned"),
});

export const eventsTool = tool({
  description:
    "Get a curated list of events for a city. Optionally filter by event type and limit.",
  inputSchema: z.object({
    city: z.string().min(1, "City is required").describe("City to search events for"),
    event_type: z.string().min(1).optional().describe("Optional event type filter (e.g. tech, music, arts)"),
    limit: z.number().int().min(1).max(25).optional().default(5).describe("Maximum number of events to return"),
  }),
  outputSchema: eventsToolOutputSchema,
  async execute({ city, event_type, limit }) {
    const requestedLimit = limit ?? 5;
    const skills = await client.skills.executeSkill({
      skill_id: env.EVENTS_SKILL_ID,
      parameters: {
        city,
        event_type,
        limit: requestedLimit,
      },
    });

    console.log("Events skill results:", skills.result);

    const payload =
      skills.result &&
      typeof skills.result === "object" &&
      skills.result !== null &&
      "data" in (skills.result as Record<string, unknown>)
        ? (skills.result as { data?: unknown }).data
        : skills.result;

    const parsed = z
      .object({
        city: z.string().optional(),
        place_id: z.string().optional(),
        event_type: z.string().optional(),
        events: z.array(skillEventSchema).optional(),
        count: z.number().optional(),
      })
      .safeParse(payload);

    const requestedEventType = (event_type ?? "all").trim() || "all";
    const resolvedCity = parsed.success && parsed.data.city ? parsed.data.city : city;
    const resolvedPlaceId =
      parsed.success && parsed.data.place_id
        ? parsed.data.place_id
        : resolvedCity
          ? `eventbrite:${resolvedCity}`
          : "eventbrite:unknown";
    const resolvedEventType =
      parsed.success && parsed.data.event_type ? parsed.data.event_type : requestedEventType;

    const rawEvents = parsed.success ? parsed.data.events ?? [] : [];

    const typeFilteredEvents =
      requestedEventType.toLowerCase() === "all"
        ? rawEvents
        : rawEvents.filter((event) => {
          const tags = event.tags ?? [];
          if (tags.some((tag) => tag.toLowerCase() === requestedEventType.toLowerCase())) {
            return true;
          }
          const haystack = `${event.name} ${event.summary ?? ""}`.toLowerCase();
          return haystack.includes(requestedEventType.toLowerCase());
        });

    const normalizedEvents = typeFilteredEvents.map((event) => {
      const venue = event.venue ?? {};
      const venueCity = venue.city ?? resolvedCity ?? "";
      const venueAddress = venue.address ?? "";
      const venueName = venue.name ?? (event.is_online ? "Online" : "Venue TBD");
      const safeVenue: StaticVenue = {
        name: venueName,
        city: venueCity,
        region: venue.region ?? "",
        country: venue.country ?? "",
        address: venueAddress || (event.is_online ? "Virtual event" : ""),
        latitude: venue.latitude ?? "",
        longitude: venue.longitude ?? "",
      };

      const start = normalizeDateTime({ date: event.start_date, time: event.start_time });
      const end = normalizeDateTime({ date: event.end_date });
      const startDate = start.start_date;
      const startTime = start.start_time;
      const endDate = end.start_date || startDate;

      const isOnline = coerceBoolean(event.is_online) ?? false;
      const priceText = normalizePrice(event.price);
      const isFree = coerceBoolean(event.is_free) ?? priceText.toLowerCase().includes("free");
      const isSoldOut = coerceBoolean(event.is_sold_out) ?? false;

      return {
        id: event.id,
        name: event.name,
        url: event.url ?? "",
        start_date: startDate,
        start_time: startTime,
        end_date: endDate,
        timezone: event.timezone ?? "",
        is_online: isOnline,
        is_free: isFree,
        is_sold_out: isSoldOut,
        price: priceText || (isFree ? "Free" : ""),
        venue: {
          ...safeVenue,
          google_maps_url: buildGoogleMapsUrl(safeVenue),
        },
        image_url: event.image_url ?? "",
        summary: event.summary ?? "",
      };
    });

    const output = {
      city: resolvedCity,
      place_id: resolvedPlaceId,
      event_type: resolvedEventType,
      events: normalizedEvents,
      count: typeof parsed.data?.count === "number" ? parsed.data.count : normalizedEvents.length,
    };

    const validated = eventsToolOutputSchema.safeParse(output);
    if (!validated.success) {
      throw new Error(`Events tool output validation failed: ${validated.error.message}`);
    }

    return validated.data;
  },
});

export type EventsToolInput = {
  city: string;
  event_type?: string;
  limit?: number;
};

export type EventsToolOutput = {
  city: string;
  place_id: string;
  event_type: string;
  events: Array<z.infer<typeof eventSchema>>;
  count: number;
};
