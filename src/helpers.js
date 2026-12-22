import { useEffect, useState } from "react";

const KM_PER_MILE = 1.609344;

// Length in km of a line of [longitude, latitude] points
export const lineLength = (points) => {
  const rad = Math.PI / 180;
  let km = 0;
  for (let i = 1; i < points.length; i++) {
    const [lon1, lat1] = points[i - 1];
    const [lon2, lat2] = points[i];
    const a =
      Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
      Math.cos(lat1 * rad) *
        Math.cos(lat2 * rad) *
        Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
    km += 2 * 6371 * Math.asin(Math.sqrt(a));
  }
  return km;
};

export const showDistance = (km, miles) =>
  miles ? `${(km / KM_PER_MILE).toFixed(1)} mi` : `${km.toFixed(1)} km`;

export const showPace = (minutes, km, miles) => {
  const seconds = Math.round((minutes * 60) / (miles ? km / KM_PER_MILE : km));
  const rest = String(seconds % 60).padStart(2, "0");
  return `${Math.floor(seconds / 60)}:${rest} per ${miles ? "mile" : "km"}`;
};

// The day as YYYY-MM-DD in the visitor's own time zone
export const dayOf = (time) => {
  const local = new Date(time);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
};
export const today = () => dayOf(new Date());

export const daysUntil = (date) =>
  Math.round((Date.parse(date) - Date.parse(today())) / 86400000);

export const showDate = (date) =>
  new Date(`${date}T12:00`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export const newId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// State that is kept on this device
export const useStored = (key, initial) => {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error("Couldn't save on this device", error);
    }
  }, [key, value]);
  return [value, setValue];
};
