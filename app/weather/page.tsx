
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CloudSun,
  Droplets,
  MapPin,
  RefreshCw,
  Thermometer,
  Wind,
  CloudRain,
} from "lucide-react";

type WeatherData = {
  success?: boolean;
  error?: string;
  location?: {
    name: string;
    region: string;
    country: string;
  };
  current?: {
    time: string;
    temperatureC: number;
    feelsLikeC: number | null;
    humidityPercent: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
    description: string;
  };
  today?: {
    date: string;
    maximumC: number | null;
    minimumC: number | null;
    rainProbabilityPercent: number | null;
  };
  attribution?: string;
};

export default function WeatherPage() {
  const [city, setCity] = useState("Prayagraj");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function getWeather(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!city.trim() || loading) return;

    setLoading(true);
    setError("");
    setWeather(null);

    try {
      const response = await fetch(
        `/api/weather?city=${encodeURIComponent(city.trim())}`,
        { cache: "no-store" }
      );

      const data = (await response.json()) as WeatherData;

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to get weather.");
      }

      setWeather(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="app-shell"
      data-theme="dark"
      style={{
        minHeight: "100vh",
        padding: "28px",
        background: "var(--page)",
        color: "var(--text)",
      }}
    >
      <div style={{ maxWidth: "1050px", margin: "0 auto" }}>
        <Link
          href="/"
          style={{
            display: "inline-flex",
            gap: "8px",
            alignItems: "center",
            color: "var(--text-secondary)",
            textDecoration: "none",
            fontSize: "13px",
            marginBottom: "24px",
          }}
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </Link>

        <header style={{ marginBottom: "28px" }}>
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            <CloudSun size={32} color="var(--accent)" />
            <h1 style={{ fontSize: "28px", fontWeight: 700 }}>
              Weather Center
            </h1>
          </div>

          <p
            style={{
              color: "var(--text-secondary)",
              marginTop: "8px",
              fontSize: "14px",
            }}
          >
            Live weather information powered by Open-Meteo.
          </p>
        </header>

        <form
          onSubmit={getWeather}
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            padding: "18px",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "14px",
          }}
        >
          <input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Enter a city..."
            aria-label="City name"
            style={{
              flex: "1 1 220px",
              minWidth: 0,
              padding: "13px",
              borderRadius: "9px",
              border: "1px solid var(--border)",
              background: "var(--surface-raised)",
              color: "var(--text)",
            }}
          />

          <button
            type="submit"
            disabled={loading || !city.trim()}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "12px 20px",
              border: "none",
              borderRadius: "9px",
              background: "var(--accent)",
              color: "#17140f",
              fontWeight: 600,
              cursor: "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            <RefreshCw size={16} />
            {loading ? "Loading..." : "Get Weather"}
          </button>
        </form>

        {error && (
          <div
            style={{
              marginTop: "18px",
              padding: "14px",
              border: "1px solid var(--danger)",
              borderRadius: "10px",
              color: "var(--danger)",
            }}
          >
            {error}
          </div>
        )}

        {loading && (
          <p style={{ marginTop: "25px", color: "var(--text-secondary)" }}>
            Fetching live weather information...
          </p>
        )}

        {weather?.success && weather.current && (
          <div style={{ marginTop: "24px" }}>
            <section
              style={{
                padding: "26px",
                borderRadius: "16px",
                background: "var(--surface)",
                border: "1px solid var(--border)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <MapPin size={17} color="var(--accent)" />
                <span style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
                  {weather.location?.name}, {weather.location?.region},{" "}
                  {weather.location?.country}
                </span>
              </div>

              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "12px",
                  marginTop: "22px",
                }}
              >
                CURRENT CONDITIONS
              </p>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "20px",
                  flexWrap: "wrap",
                  marginTop: "8px",
                }}
              >
                <CloudSun size={64} color="var(--accent)" />
                <div>
                  <div
                    style={{
                      fontSize: "52px",
                      fontWeight: 700,
                      letterSpacing: "-2px",
                    }}
                  >
                    {weather.current.temperatureC}°C
                  </div>
                  <div style={{ color: "var(--text-secondary)" }}>
                    {weather.current.description}
                  </div>
                </div>
              </div>

              <p
                style={{
                  fontSize: "12px",
                  color: "var(--text-muted)",
                  marginTop: "18px",
                }}
              >
                Observation time: {weather.current.time}
              </p>
            </section>

            <h2
              style={{
                fontSize: "18px",
                fontWeight: 650,
                marginTop: "28px",
                marginBottom: "14px",
              }}
            >
              Weather Details
            </h2>

            <section
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "14px",
              }}
            >
              {[
                {
                  label: "Feels Like",
                  value: `${weather.current.feelsLikeC ?? "N/A"}°C`,
                  icon: <Thermometer />,
                },
                {
                  label: "Humidity",
                  value: `${weather.current.humidityPercent ?? "N/A"}%`,
                  icon: <Droplets />,
                },
                {
                  label: "Wind Speed",
                  value: `${weather.current.windSpeedKmh ?? "N/A"} km/h`,
                  icon: <Wind />,
                },
                {
                  label: "Precipitation",
                  value: `${weather.current.precipitationMm ?? "N/A"} mm`,
                  icon: <CloudRain />,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "13px",
                    padding: "19px",
                  }}
                >
                  <div style={{ color: "var(--accent)" }}>{item.icon}</div>

                  <p
                    style={{
                      color: "var(--text-muted)",
                      fontSize: "12px",
                      marginTop: "14px",
                    }}
                  >
                    {item.label}
                  </p>

                  <strong
                    style={{
                      display: "block",
                      fontSize: "21px",
                      marginTop: "5px",
                    }}
                  >
                    {item.value}
                  </strong>
                </div>
              ))}
            </section>

            {weather.today && (
              <section
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "13px",
                  padding: "20px",
                  marginTop: "20px",
                }}
              >
                <h2 style={{ fontSize: "17px", fontWeight: 650 }}>
                  Today&apos;s Forecast
                </h2>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "28px",
                    marginTop: "18px",
                  }}
                >
                  <div>
                    <p style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                      Maximum
                    </p>
                    <strong>{weather.today.maximumC ?? "N/A"}°C</strong>
                  </div>

                  <div>
                    <p style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                      Minimum
                    </p>
                    <strong>{weather.today.minimumC ?? "N/A"}°C</strong>
                  </div>

                  <div>
                    <p style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                      Rain Probability
                    </p>
                    <strong>
                      {weather.today.rainProbabilityPercent ?? "N/A"}%
                    </strong>
                  </div>
                </div>
              </section>
            )}

            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "11px",
                marginTop: "18px",
              }}
            >
              {weather.attribution}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
