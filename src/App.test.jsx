import React from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import App from "./App";
import { showPace, today } from "./helpers";
import { ROUTES } from "./routes";

vi.mock("./components/route_map", () => ({
  default: ({ drawing, onTap }) =>
    drawing && (
      <button onClick={() => onTap([-123.12, 49.28 + Math.random() / 100])}>tap map</button>
    ),
}));

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(window, "confirm").mockReturnValue(true);
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      current: { temperature_2m: 10, weather_code: 61, wind_speed_10m: 16.09 },
    }),
  });
});
afterEach(cleanup);

const section = (name) =>
  within(screen.getByRole("heading", { name }).closest("section"));
const type = (box, value) => fireEvent.change(box, { target: { value } });

test("the routes have the lengths their names promise", () => {
  const [five, ten, half] = ROUTES.map((route) => route.km);
  expect(five).toBeGreaterThan(4.8);
  expect(five).toBeLessThan(5.7);
  expect(ten).toBeGreaterThan(9.7);
  expect(ten).toBeLessThan(10.9);
  expect(half).toBeGreaterThan(20);
  expect(half).toBeLessThan(21.6);
});

test("weather follows the chosen units, and a failure is explained", async () => {
  render(<App />);
  await screen.findByText(/Rain, wind 16 km\/h/);
  fireEvent.click(screen.getByLabelText("Show miles"));
  expect(screen.getByText("50°F")).toBeTruthy();
  expect(screen.getByText(/wind 10 mph/)).toBeTruthy();
  cleanup();
  fetch.mockRejectedValueOnce(new Error("down"));
  render(<App />);
  await screen.findByText("Weather isn't available right now");
});

test("a run can be added, changed, kept after a reload and deleted", () => {
  render(<App />);
  type(section("My runs").getByLabelText("Route"), "5k");
  type(section("My runs").getByLabelText("Minutes"), "30");
  fireEvent.click(screen.getByText("Add run"));
  fireEvent.click(section("My runs").getByText("Edit"));
  type(section("My runs").getByLabelText("Minutes"), "28");
  fireEvent.click(screen.getByText("Save changes"));
  cleanup();
  render(<App />);
  expect(section("My runs").getByText(/28 min/)).toBeTruthy();
  expect(section("My runs").getByText(/over 1 run/)).toBeTruthy();
  fireEvent.click(section("My runs").getByText("Delete"));
  expect(section("My runs").queryByText(/28 min/)).toBeNull();
});

test("a drawn route is saved, and its runs survive deleting it", () => {
  render(<App />);
  fireEvent.click(screen.getByText("Draw your own route"));
  expect(screen.getByText("Save route").disabled).toBe(true);
  fireEvent.click(screen.getByText("tap map"));
  fireEvent.click(screen.getByText("tap map"));
  type(screen.getByLabelText("Name"), "Beach loop");
  fireEvent.click(screen.getByText("Save route"));
  const option = screen.getByRole("option", { name: "Beach loop" });
  type(section("My runs").getByLabelText("Route"), option.value);
  type(section("My runs").getByLabelText("Minutes"), "20");
  fireEvent.click(screen.getByText("Add run"));
  fireEvent.click(screen.getByText("Delete this route"));
  expect(screen.queryByRole("option", { name: "Beach loop" })).toBeNull();
  fireEvent.click(section("My runs").getByText("Edit"));
  type(section("My runs").getByLabelText("Minutes"), "21");
  fireEvent.click(screen.getByText("Save changes"));
  expect(section("My runs").getByRole("heading", { name: "Beach loop" })).toBeTruthy();
});

test("a new run starts with the route picked on the map", () => {
  render(<App />);
  type(section("My runs").getByLabelText("Minutes"), "120");
  fireEvent.click(screen.getByRole("button", { name: /Half marathon/ }));
  expect(section("My runs").getByLabelText("Minutes").value).toBe("120");
  fireEvent.click(screen.getByText("Add run"));
  expect(section("My runs").getByRole("heading", { name: "Half marathon" })).toBeTruthy();
});

test("a run from a watch is added once, and keeps its GPS line when changed", async () => {
  const points = [0, 1, 2, 3].map(
    (i) =>
      `<trkpt lat="${49.28 + i / 100}" lon="-123.1"><time>2026-05-02T19:0${i}:00Z</time></trkpt>`
  );
  const file = new File(
    [`<gpx><trk><name>Seawall</name><trkseg>${points.join("")}</trkseg></trk></gpx>`],
    "run.gpx"
  );
  render(<App />);
  const choose = () =>
    fireEvent.change(screen.getByLabelText("Add runs from a file"), {
      target: { files: [file] },
    });
  choose();
  await screen.findByText("Added 1 run.");
  expect(screen.getByText(/On the map: Seawall/)).toBeTruthy();
  choose();
  await screen.findByText(/already added/);
  fireEvent.click(section("My runs").getByText("Edit"));
  type(section("My runs").getByLabelText(/How did it go/), "Windy");
  fireEvent.click(screen.getByText("Save changes"));
  const [run] = JSON.parse(localStorage.getItem("sprint-runs"));
  expect(run).toMatchObject({ name: "Seawall", note: "Windy" });
  expect(run.points.length).toBeGreaterThan(1);
});

test("races count down and past ones are hidden", () => {
  localStorage.setItem(
    "sprint-races",
    JSON.stringify([
      { id: "a", name: "Old race", date: "2020-01-01" },
      { id: "b", name: "Next race", date: today() },
    ])
  );
  render(<App />);
  expect(section("My races").getByText("Today")).toBeTruthy();
  expect(screen.queryByText("Old race")).toBeNull();
});

test("pace is shown in minutes and seconds", () => {
  expect(showPace(27.5, 5, false)).toBe("5:30 per km");
  expect(showPace(30, 5 * 1.609344, true)).toBe("6:00 per mile");
});
