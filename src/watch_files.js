import { dayOf, lineLength } from "./helpers";

// Reads runs out of the files that watches and running apps export:
// GPX, TCX, or a zip with those inside, such as an Apple Health export.

// An Apple Health export can hold years of workouts
const MOST_FROM_ZIP = 60;
// A longer gap between two points is a pause, and doesn't count as running
const PAUSE_SECONDS = 60;

const all = (node, name) => [...node.getElementsByTagNameNS("*", name)];
const textOf = (node, name) => all(node, name)[0]?.textContent.trim();

const gpxPoint = (node) => ({
  point: [Number(node.getAttribute("lon")), Number(node.getAttribute("lat"))],
  time: Date.parse(textOf(node, "time")),
});
const tcxPoint = (node) => ({
  point: [
    Number(textOf(node, "LongitudeDegrees") ?? NaN),
    Number(textOf(node, "LatitudeDegrees") ?? NaN),
  ],
  time: Date.parse(textOf(node, "Time")),
});

// Drops points that are within about 5 metres of the line without them, so that
// hundreds of runs fit on the device (Ramer-Douglas-Peucker)
export const simplify = (points, tolerance = 0.00005) => {
  const keep = new Set([0, points.length - 1]);
  const parts = [[0, points.length - 1]];
  const squash = Math.cos((points[0][1] * Math.PI) / 180);
  while (parts.length) {
    const [from, to] = parts.pop();
    const [ax, ay] = points[from];
    const dx = (points[to][0] - ax) * squash;
    const dy = points[to][1] - ay;
    const length = dx * dx + dy * dy;
    let far = 0;
    let index = 0;
    for (let i = from + 1; i < to; i++) {
      const x = (points[i][0] - ax) * squash;
      const y = points[i][1] - ay;
      const along = length
        ? Math.max(0, Math.min(1, (x * dx + y * dy) / length))
        : 0;
      const distance = Math.hypot(x - along * dx, y - along * dy);
      if (distance > far) {
        far = distance;
        index = i;
      }
    }
    if (far > tolerance) {
      keep.add(index);
      parts.push([from, index], [index, to]);
    }
  }
  return points
    .filter((_, i) => keep.has(i))
    .map((point) => point.map((value) => Number(value.toFixed(5))));
};

const toRun = (name, segments) => {
  const parts = segments
    .map((segment) =>
      segment.filter(({ point, time }) => point.every(Number.isFinite) && time)
    )
    .filter((segment) => segment.length > 1);
  if (!parts.length) return null;
  let seconds = 0;
  for (const part of parts) {
    for (let i = 1; i < part.length; i++) {
      const gap = (part[i].time - part[i - 1].time) / 1000;
      if (gap > 0 && gap <= PAUSE_SECONDS) seconds += gap;
    }
  }
  const km = parts.reduce(
    (sum, part) => sum + lineLength(part.map(({ point }) => point)),
    0
  );
  if (km < 0.05 || seconds < 30) return null;
  const start = parts[0][0].time;
  return {
    // Apple calls every one of them "Route" and the date
    name: !name || /^route\b/i.test(name) ? "Run" : name.slice(0, 60),
    start,
    date: dayOf(new Date(start)),
    km,
    minutes: Math.round(seconds / 6) / 10,
    points: simplify(parts.flat().map(({ point }) => point)),
  };
};

export const readRuns = (xml) => {
  const file = new DOMParser().parseFromString(xml, "application/xml");
  return [
    ...all(file, "trk").map((track) =>
      toRun(
        [...track.children].find((child) => child.localName === "name")?.textContent.trim(),
        all(track, "trkseg").map((segment) => all(segment, "trkpt").map(gpxPoint))
      )
    ),
    ...all(file, "Activity").map((activity) =>
      toRun(
        "",
        all(activity, "Track").map((track) => all(track, "Trackpoint").map(tcxPoint))
      )
    ),
  ].filter(Boolean);
};

// Only opens the workouts inside the zip: the rest of an Apple Health export
// can be too big to read
const unzip = async (file) => {
  const tail = new DataView(
    await file.slice(Math.max(0, file.size - 65557)).arrayBuffer()
  );
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("Not a complete zip file");
  const size = tail.getUint32(end + 12, true);
  const offset = tail.getUint32(end + 16, true);
  if (offset === 0xffffffff) throw new Error("The zip file is too big");
  const list = new DataView(await file.slice(offset, offset + size).arrayBuffer());

  const entries = [];
  for (let at = 0; at + 46 <= list.byteLength; ) {
    const nameLength = list.getUint16(at + 28, true);
    entries.push({
      name: new TextDecoder().decode(new Uint8Array(list.buffer, at + 46, nameLength)),
      packed: list.getUint16(at + 10, true) !== 0,
      size: list.getUint32(at + 20, true),
      offset: list.getUint32(at + 42, true),
    });
    at += 46 + nameLength + list.getUint16(at + 30, true) + list.getUint16(at + 32, true);
  }
  const workouts = entries
    .filter(({ name }) => /\.(gpx|tcx)$/i.test(name) && !/(^|\/)(\._|__MACOSX)/.test(name))
    // Apple puts the date in the name, so this is newest first
    .sort((a, b) => b.name.localeCompare(a.name))
    .slice(0, MOST_FROM_ZIP);

  return Promise.all(
    workouts.map(async (entry) => {
      const head = new DataView(
        await file.slice(entry.offset, entry.offset + 30).arrayBuffer()
      );
      const from =
        entry.offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
      const data = file.slice(from, from + entry.size);
      return entry.packed
        ? new Response(
            data.stream().pipeThrough(new DecompressionStream("deflate-raw"))
          ).text()
        : data.text();
    })
  );
};

// Every run in the chosen files, newest first
export const readFiles = async (files) => {
  const runs = [];
  for (const file of files) {
    const texts = /\.zip$/i.test(file.name) ? await unzip(file) : [await file.text()];
    for (const text of texts) runs.push(...readRuns(text));
  }
  return runs.sort((a, b) => b.start - a.start);
};
