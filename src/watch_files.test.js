import { readRuns } from "./watch_files";

const at = (seconds) => new Date(Date.UTC(2026, 4, 2, 19, 0, seconds)).toISOString();
const gpx = (points, name = "Morning Run") => `<?xml version="1.0"?>
<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${name}</name><trkseg>
${points.map(([lat, s]) => `<trkpt lat="${lat}" lon="-123.1"><time>${at(s)}</time></trkpt>`).join("")}
</trkseg></trk></gpx>`;

// 0.01 degrees north is 1.112 km
const steady = Array.from({ length: 11 }, (_, i) => [49.28 + i / 1000, i * 30]);

test("a GPX run has its distance, time and name", () => {
  const [run] = readRuns(gpx(steady));
  expect(run.name).toBe("Morning Run");
  expect(run.km).toBeCloseTo(1.112, 2);
  expect(run.minutes).toBe(5);
  expect(run.points).toHaveLength(2); // a straight line needs only its ends
});

test("a pause doesn't count, and Apple's file names are not shown", () => {
  const paused = steady.map(([lat, s], i) => [lat, i > 5 ? s + 600 : s]);
  const [run] = readRuns(gpx(paused, "Route 2026-05-02 7:00am"));
  expect(run.minutes).toBe(4.5);
  expect(run.name).toBe("Run");
});

test("a TCX run is read, even with points that have no GPS", () => {
  const points = steady.map(
    ([lat, s]) =>
      `<Trackpoint><Time>${at(s)}</Time><Position><LatitudeDegrees>${lat}</LatitudeDegrees><LongitudeDegrees>-123.1</LongitudeDegrees></Position></Trackpoint>`
  );
  const [run] = readRuns(
    `<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2"><Activities><Activity Sport="Running"><Lap><Track><Trackpoint><Time>${at(0)}</Time></Trackpoint>${points.join("")}</Track></Lap></Activity></Activities></TrainingCenterDatabase>`
  );
  expect(run.km).toBeCloseTo(1.112, 2);
  expect(run.minutes).toBe(5);
});

test("other files hold no runs", () => {
  expect(readRuns("hello")).toEqual([]);
  expect(readRuns(gpx([[49.28, 0]]))).toEqual([]);
});
