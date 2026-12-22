import React from "react";
import { daysUntil, newId, showDate, today, useStored } from "../helpers";

const countdown = (days) =>
  days === 0 ? "Today" : days === 1 ? "Tomorrow" : `${days} days to go`;

export default function Races() {
  const [races, setRaces] = useStored("sprint-races", []);

  const save = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setRaces([
      ...races,
      { id: newId(), name: data.get("name").trim(), date: data.get("date") },
    ]);
    form.reset();
  };

  const upcoming = races
    .filter((race) => daysUntil(race.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section>
      <h2>My races</h2>
      <form onSubmit={save}>
        <label>
          Race
          <input name="name" required maxLength="80" pattern=".*\S.*" />
        </label>
        <label>
          Race day
          <input type="date" name="date" required min={today()} />
        </label>
        <div className="actions">
          <button>Add race</button>
        </div>
      </form>
      <ul className="entries">
        {upcoming.map((race) => (
          <li key={race.id}>
            <h3>{race.name}</h3>
            <p>
              <strong>{countdown(daysUntil(race.date))}</strong>, {showDate(race.date)}
            </p>
            <div className="actions">
              <button
                className="quiet"
                onClick={() => setRaces(races.filter(({ id }) => id !== race.id))}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
