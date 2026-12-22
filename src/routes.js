import points from "./routes.json";
import { lineLength } from "./helpers";

export const ROUTES = [
  {
    id: "5k",
    name: "5K",
    note: "Along Coal Harbour to the edge of Stanley Park, then back the same way.",
    points: points["5k"],
  },
  {
    id: "10k",
    name: "10K",
    note: "The Stanley Park Seawall, closed off through the West End.",
    points: points["10k"],
  },
  {
    id: "half",
    name: "Half marathon",
    note: "The full loop: Stanley Park, English Bay, False Creek, Chinatown and Gastown.",
    points: points.half,
  },
].map((route) => ({ ...route, km: lineLength(route.points) }));
