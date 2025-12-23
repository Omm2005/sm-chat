import { tool } from "@ai-sdk/provider-utils";
import { z } from "zod";

const WEATHER_API_URL = "https://api.openweathermap.org/data/2.5/weather";

export const weatherTool = tool({
  description:
    "Get current weather for a city using OpenWeatherMap.",
  inputSchema: z.object({
    city: z.string().min(1, "City is required"),
    units: z.enum(["standard", "metric", "imperial"]).default("metric"),
  }),
  outputSchema: z.object({
    location: z.string(),
    temperature: z.number(),
    feelsLike: z.number(),
    description: z.string(),
    humidity: z.number(),
    windSpeed: z.number(),
    units: z.string(),
  }),
  async execute({ city, units }) {
    if (!process.env.OPENWEATHERMAP_API_KEY) {
      throw new Error("OPENWEATHERMAP_API_KEY is not configured on the server");
    }

    const q = city;
    const url = `${WEATHER_API_URL}?q=${encodeURIComponent(q)}&units=${units}&appid=${process.env.OPENWEATHERMAP_API_KEY}`;

    const res = await fetch(url);
    if (!res.ok) {
      const errorText = await res.text().catch(() => res.statusText);
      throw new Error(
        `Failed to fetch weather (${res.status}): ${errorText || "Unknown error"}`
      );
    }

    const data = (await res.json()) as {
      name?: string;
      main?: { temp?: number; feels_like?: number; humidity?: number };
      weather?: Array<{ description?: string }>;
      wind?: { speed?: number };
    };

    return {
      location: data.name || city,
      temperature: data.main?.temp ?? NaN,
      feelsLike: data.main?.feels_like ?? NaN,
      description: data.weather?.[0]?.description || "No description",
      humidity: data.main?.humidity ?? NaN,
      windSpeed: data.wind?.speed ?? NaN,
      units,
    };
  },
});

export type WeatherToolInput = {
  city: string;
  units?: "standard" | "metric" | "imperial";
};

export type WeatherToolOutput = {
  location: string;
  temperature: number;
  feelsLike: number;
  description: string;
  humidity: number;
  windSpeed: number;
  units: string;
};



