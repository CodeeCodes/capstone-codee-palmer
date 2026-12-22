import React, { useState } from "react";
import Races from "./components/races";
import RouteMap from "./components/route_map";
import RoutePanel from "./components/route_panel";
import Runs from "./components/runs";
import Weather from "./components/weather";
import { useStored } from "./helpers";
import { ROUTES } from "./routes";

export default function App() {
  const [miles, setMiles] = useStored("sprint-miles", false);
  const [ownRoutes, setOwnRoutes] = useStored("sprint-routes", []);
  const [selectedId, setSelectedId] = useState("10k");
  // The points of the route being drawn, or null when not drawing
  const [draft, setDraft] = useState(null);

  // A run from a watch that is shown on the map instead of the selected route
  const [shownRun, setShownRun] = useState(null);

  const routes = [...ROUTES, ...ownRoutes];
  const selected = routes.find((route) => route.id === selectedId) || ROUTES[1];

  return (
    <>
      <header>
        <span className="logo">Sprint</span>
        <Weather miles={miles} />
        <button
          className="units"
          onClick={() => setMiles(!miles)}
          aria-label={miles ? "Show kilometres" : "Show miles"}
        >
          {miles ? "mi" : "km"}
        </button>
      </header>
      <main>
        <div className="explore">
          <RoutePanel
            routes={routes}
            selected={selected}
            onSelect={(id) => {
              setSelectedId(id);
              setShownRun(null);
            }}
            shownRun={shownRun}
            draft={draft}
            onDraft={(points) => {
              setDraft(points);
              setShownRun(null);
            }}
            onSave={(route) => {
              setOwnRoutes([...ownRoutes, route]);
              setSelectedId(route.id);
              setDraft(null);
            }}
            onDelete={(id) =>
              setOwnRoutes(ownRoutes.filter((route) => route.id !== id))
            }
            miles={miles}
          />
          <RouteMap
            points={draft || shownRun?.points || selected.points}
            drawing={Boolean(draft)}
            onTap={(point) => setDraft((points) => points && [...points, point])}
          />
        </div>
        <div className="mine">
          <Runs
            routes={routes}
            selectedId={selected.id}
            shownRun={shownRun}
            onShow={(run) => {
              setDraft(null);
              setShownRun(run);
            }}
            miles={miles}
          />
          <Races />
        </div>
      </main>
      <footer>
        <p>
          Your routes, runs and races are saved on this device only. Clearing
          your browser data removes them.
        </p>
        <p>
          Made by <a href="https://github.com/CodeeCodes">Codee Palmer</a>.
          Weather from <a href="https://open-meteo.com/">Open-Meteo</a>.
        </p>
      </footer>
    </>
  );
}
