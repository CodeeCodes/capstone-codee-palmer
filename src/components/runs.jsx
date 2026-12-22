import React, { useState } from "react";
import {
  newId,
  showDate,
  showDistance,
  showPace,
  today,
  useStored,
} from "../helpers";
import WatchImport from "./watch_import";

const newestFirst = (runs) => runs.sort((a, b) => b.date.localeCompare(a.date));

export default function Runs({ routes, selectedId, shownRun, onShow, miles }) {
  const [runs, setRuns] = useStored("sprint-runs", []);
  // The run being changed, or null when adding a new one
  const [editing, setEditing] = useState(null);

  const save = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    // A run keeps its route's name and length, even if the route is deleted
    const route = routes.find(({ id }) => id === data.get("route")) || {
      id: editing.routeId,
      name: editing.name,
      km: editing.km,
    };
    const run = {
      // The GPS line and start time of a run from a watch, unless it was
      // changed to another route
      ...(editing?.points && route.id === editing.routeId
        ? { points: editing.points, start: editing.start }
        : {}),
      id: editing?.id || newId(),
      routeId: route.id,
      name: route.name,
      km: route.km,
      date: data.get("date"),
      minutes: Number(data.get("minutes")),
      note: data.get("note").trim(),
    };
    setRuns(newestFirst([run, ...runs.filter(({ id }) => id !== run.id)]));
    if (shownRun?.id === run.id) onShow(null);
    setEditing(null);
    form.reset();
  };

  // Returns false if they don't fit on this device
  const addFromWatch = (found) => {
    const added = found.map((run) => {
      const id = newId();
      return { ...run, id, routeId: `watch-${id}`, note: "" };
    });
    const next = newestFirst([...added, ...runs]);
    try {
      localStorage.setItem("sprint-runs", JSON.stringify(next));
    } catch (error) {
      console.error(error);
      return false;
    }
    setRuns(next);
    onShow(added[0]);
    return true;
  };

  const total = runs.reduce((sum, run) => sum + run.km, 0);
  const routeGone = editing && !routes.some(({ id }) => id === editing.routeId);

  return (
    <section>
      <h2>My runs</h2>
      <form onSubmit={save} key={editing?.id || "new"}>
        <label>
          Route
          {/* A new run starts with the route that is picked on the map */}
          <select
            name="route"
            key={editing ? editing.id : selectedId}
            defaultValue={editing ? editing.routeId : selectedId}
          >
            {routeGone && <option value={editing.routeId}>{editing.name}</option>}
            {routes.map((route) => (
              <option value={route.id} key={route.id}>
                {route.name}
              </option>
            ))}
          </select>
        </label>
        <div className="pair">
          <label>
            Date
            <input type="date" name="date" required max={today()} defaultValue={editing?.date || today()} />
          </label>
          <label>
            Minutes
            <input type="number" name="minutes" inputMode="decimal" required min="1" max="2000" step="any" defaultValue={editing?.minutes} />
          </label>
        </div>
        <label>
          How did it go? (optional)
          <textarea name="note" rows="2" maxLength="300" defaultValue={editing?.note} />
        </label>
        <div className="actions">
          <button>{editing ? "Save changes" : "Add run"}</button>
          {editing && (
            <button type="button" className="quiet" onClick={() => setEditing(null)}>
              Cancel
            </button>
          )}
        </div>
      </form>
      <WatchImport
        have={runs.map(({ start }) => start)}
        onAdd={addFromWatch}
        miles={miles}
      />
      {runs.length > 0 && (
        <>
          <p className="total">
            {showDistance(total, miles)} over {runs.length}{" "}
            {runs.length === 1 ? "run" : "runs"}
          </p>
          <ul className="entries">
            {runs.map((run) => (
              <li key={run.id}>
                <h3>{run.name}</h3>
                <p>
                  {showDate(run.date)}, {showDistance(run.km, miles)}, {run.minutes} min,{" "}
                  {showPace(run.minutes, run.km, miles)}
                </p>
                {run.note && <p>{run.note}</p>}
                <div className="actions">
                  {run.points && (
                    <button
                      className="quiet"
                      aria-pressed={shownRun?.id === run.id}
                      onClick={() => {
                        onShow(run);
                        document.querySelector(".map")?.scrollIntoView();
                      }}
                    >
                      Show on map
                    </button>
                  )}
                  <button className="quiet" onClick={() => setEditing(run)}>
                    Edit
                  </button>
                  <button
                    className="quiet"
                    onClick={() => {
                      if (!window.confirm("Delete this run?")) return;
                      setRuns(runs.filter(({ id }) => id !== run.id));
                      if (editing?.id === run.id) setEditing(null);
                      if (shownRun?.id === run.id) onShow(null);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
