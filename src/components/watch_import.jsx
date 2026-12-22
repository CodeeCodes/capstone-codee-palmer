import React, { useRef, useState } from "react";
import { showDate, showDistance } from "../helpers";
import { readFiles } from "../watch_files";

// "have" is the start times of the runs that were added before
export default function WatchImport({ have, onAdd, miles }) {
  const [found, setFound] = useState([]);
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  const inputRef = useRef(null);

  const add = (runs) => {
    if (!runs.length) return;
    setFound([]);
    setMessage(
      onAdd(runs)
        ? `Added ${runs.length === 1 ? "1 run" : `${runs.length} runs`}.`
        : "There isn't enough space on this device. Try fewer runs."
    );
  };

  const read = async (event) => {
    const files = [...event.target.files];
    if (!files.length) return;
    setFound([]);
    setMessage("");
    setReading(true);
    try {
      const runs = await readFiles(files);
      const fresh = runs.filter(({ start }) => !have.includes(start));
      if (!runs.length) {
        setMessage(
          "No runs with GPS were found in that file. Choose a GPX, TCX or Apple Health zip file."
        );
      } else if (!fresh.length) {
        setMessage("You already added everything in that file.");
      } else if (fresh.length === 1) {
        add(fresh);
      } else {
        setFound(fresh);
      }
    } catch (error) {
      console.error(error);
      setMessage("That file couldn't be opened. Please try exporting it again.");
    }
    setReading(false);
    // So that the same file can be chosen again
    if (inputRef.current) inputRef.current.value = "";
  };

  const choose = (event) => {
    event.preventDefault();
    const chosen = new FormData(event.currentTarget).getAll("run").map(Number);
    add(found.filter(({ start }) => chosen.includes(start)));
  };

  return (
    <div className="watch">
      <h3>From your watch</h3>
      <label className="file">
        {reading ? "Opening..." : "Add runs from a file"}
        <input type="file" multiple ref={inputRef} onChange={read} disabled={reading} />
      </label>
      <p role="status">{message}</p>
      {found.length > 0 && (
        <form onSubmit={choose}>
          <p>
            Choose what to add. Walks and rides may be in this list too.
          </p>
          <ul>
            {found.map((run) => (
              <li key={run.start}>
                <label>
                  <input type="checkbox" name="run" value={run.start} />
                  <span>
                    {showDate(run.date)}, {showDistance(run.km, miles)}, {run.minutes} min
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="actions">
            <button>Add chosen</button>
            <button type="button" className="quiet" onClick={() => setFound([])}>
              Cancel
            </button>
          </div>
        </form>
      )}
      <details>
        <summary>How to get the file</summary>
        <p>
          <strong>Apple Watch:</strong> in the Health app on your iPhone, tap your
          picture, then Export All Health Data. Save the zip file to Files and
          choose it here. The 60 newest workouts are listed.
        </p>
        <p>
          <strong>Garmin:</strong> open the activity on the Garmin Connect website
          and choose Export to GPX.
        </p>
        <p>
          <strong>Strava:</strong> open your activity on the Strava website and
          choose Export GPX.
        </p>
      </details>
    </div>
  );
}
