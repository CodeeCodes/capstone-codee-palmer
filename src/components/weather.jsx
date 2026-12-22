import React, { useEffect, useState } from "react";

const URL =
  "https://api.open-meteo.com/v1/forecast?latitude=49.29&longitude=-123.13" +
  "&current=temperature_2m,weather_code,wind_speed_10m";

// Weather codes are listed at https://open-meteo.com/en/docs
export const describe = (code) => {
  if (code === 0) return "Clear";
  if (code <= 2) return "Partly cloudy";
  if (code === 3) return "Cloudy";
  if (code <= 48) return "Fog";
  if (code <= 57) return "Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorm";
};

export default function Weather({ miles }) {
  const [now, setNow] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Weather answered ${response.status}`);
        return response.json();
      })
      .then((data) => setNow(data.current))
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setFailed(true);
      });
    return () => controller.abort();
  }, []);

  if (failed) return <p className="weather">Weather isn't available right now</p>;
  if (!now) return <p className="weather" />;
  const temperature = miles
    ? `${Math.round((now.temperature_2m * 9) / 5 + 32)}°F`
    : `${Math.round(now.temperature_2m)}°C`;
  const wind = miles
    ? `${Math.round(now.wind_speed_10m / 1.609344)} mph`
    : `${Math.round(now.wind_speed_10m)} km/h`;
  return (
    <p className="weather">
      <strong>{temperature}</strong> {describe(now.weather_code)}, wind {wind}
    </p>
  );
}
