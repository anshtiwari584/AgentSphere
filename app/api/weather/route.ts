
import { connection } from "next/server";

type GeocodingResponse = {
  results?: {
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
  }[];
};

type ForecastResponse = {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
  };
};

function getDescription(code: number | undefined): string {
  const descriptions: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snowfall",
    73: "Moderate snowfall",
    75: "Heavy snowfall",
    80: "Rain showers",
    81: "Moderate rain showers",
    82: "Heavy rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Severe thunderstorm with hail",
  };

  return descriptions[code ?? -1] ?? "Unknown conditions";
}

export async function GET(request: Request) {
  try {
    // Mark this route as request-time dynamic.
    await connection();

    const requestUrl = new URL(request.url);
    const city = (requestUrl.searchParams.get("city") || "Prayagraj").trim();

    if (city.length < 2 || city.length > 80) {
      return Response.json(
        { success: false, error: "Invalid city name." },
        { status: 400 }
      );
    }

    // Find city coordinates.
    const geoUrl = new URL(
      "https://geocoding-api.open-meteo.com/v1/search"
    );

    geoUrl.searchParams.set("name", city);
    geoUrl.searchParams.set("count", "1");
    geoUrl.searchParams.set("language", "en");
    geoUrl.searchParams.set("format", "json");

    const geoResponse = await fetch(geoUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!geoResponse.ok) {
      throw new Error("Weather location search failed.");
    }

    const geoData = (await geoResponse.json()) as GeocodingResponse;
    const location = geoData.results?.[0];

    if (!location) {
      return Response.json(
        { success: false, error: `Location not found: ${city}` },
        { status: 404 }
      );
    }

    // Retrieve current conditions and today's forecast.
    const forecastUrl = new URL(
      "https://api.open-meteo.com/v1/forecast"
    );

    forecastUrl.searchParams.set("latitude", String(location.latitude));
    forecastUrl.searchParams.set("longitude", String(location.longitude));

    forecastUrl.searchParams.set(
      "current",
      [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "precipitation",
        "weather_code",
        "wind_speed_10m",
      ].join(",")
    );

    forecastUrl.searchParams.set(
      "daily",
      [
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_probability_max",
      ].join(",")
    );

    forecastUrl.searchParams.set("timezone", "auto");
    forecastUrl.searchParams.set("forecast_days", "1");

    const forecastResponse = await fetch(forecastUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!forecastResponse.ok) {
      throw new Error("Weather forecast could not be retrieved.");
    }

    const forecast =
      (await forecastResponse.json()) as ForecastResponse;

    const current = forecast.current;
    const daily = forecast.daily;

    if (
      !current ||
      typeof current.temperature_2m !== "number" ||
      !daily
    ) {
      throw new Error("Weather data is incomplete.");
    }

    return Response.json({
      success: true,
      source: "Open-Meteo",
      location: {
        name: location.name,
        region: location.admin1 ?? "",
        country: location.country ?? "",
      },
      current: {
        time: current.time ?? "",
        temperatureC: current.temperature_2m,
        feelsLikeC: current.apparent_temperature ?? null,
        humidityPercent: current.relative_humidity_2m ?? null,
        precipitationMm: current.precipitation ?? null,
        windSpeedKmh: current.wind_speed_10m ?? null,
        description: getDescription(current.weather_code),
      },
      today: {
        date: daily.time?.[0] ?? "",
        maximumC: daily.temperature_2m_max?.[0] ?? null,
        minimumC: daily.temperature_2m_min?.[0] ?? null,
        rainProbabilityPercent:
          daily.precipitation_probability_max?.[0] ?? null,
      },
      attribution: "Weather data by Open-Meteo (CC BY 4.0).",
    });
  } catch (error: unknown) {
    console.error(
      "Weather API error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return Response.json(
      {
        success: false,
        error: "Unable to retrieve weather. Please try again.",
      },
      { status: 502 }
    );
  }
}
