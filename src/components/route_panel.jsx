import React from "react";
import { lineLength, newId, showDate, showDistance } from "../helpers";

export default function RoutePanel(props) {
  const { routes, selected, onSelect, draft, onDraft, onSave, onDelete, shownRun, miles } =
    props;

  if (draft) {
    const save = (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      onSave({
        id: newId(),
        name: form.get("name").trim(),
        note: form.get("note").trim(),
        points: draft,
        km: lineLength(draft),
        own: true,
      });
    };
    return (
      <form className="panel" onSubmit={save}>
        <h1>Draw a route</h1>
        <p>Tap along your route on the map. Each tap adds a straight line.</p>
        <p className="length" role="status">
          {showDistance(lineLength(draft), miles)}
        </p>
        <label>
          Name
          <input name="name" required maxLength="60" pattern=".*\S.*" />
        </label>
        <label>
          Note (optional)
          <input name="note" maxLength="200" />
        </label>
        <div className="actions">
          <button disabled={draft.length < 2}>Save route</button>
          <button
            type="button"
            className="quiet"
            disabled={!draft.length}
            onClick={() => onDraft(draft.slice(0, -1))}
          >
            Undo tap
          </button>
          <button type="button" className="quiet" onClick={() => onDraft(null)}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="panel">
      <h1>Run Vancouver</h1>
      <ul className="routes">
        {routes.map((route) => (
          <li key={route.id}>
            <button
              className="route"
              aria-pressed={!shownRun && route.id === selected.id}
              onClick={() => onSelect(route.id)}
            >
              <span>{route.name}</span>
              <span>{showDistance(route.km, miles)}</span>
            </button>
          </li>
        ))}
      </ul>
      {shownRun ? (
        <p>
          On the map: {shownRun.name}, {showDate(shownRun.date)},{" "}
          {showDistance(shownRun.km, miles)}
        </p>
      ) : (
        selected.note && <p>{selected.note}</p>
      )}
      <div className="actions">
        <button onClick={() => onDraft([])}>Draw your own route</button>
        {selected.own && !shownRun && (
          <button
            className="quiet"
            onClick={() =>
              window.confirm(`Delete ${selected.name}?`) && onDelete(selected.id)
            }
          >
            Delete this route
          </button>
        )}
      </div>
    </div>
  );
}
