import React, { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

maplibregl.setWorkerUrl(workerUrl);

const line = (points) => ({
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: points },
    },
    ...[points[0], points.at(-1)].filter(Boolean).map((point) => ({
      type: "Feature",
      properties: {},
      geometry: { type: "Point", coordinates: point },
    })),
  ],
});

export default function RouteMap({ points, drawing, onTap }) {
  const boxRef = useRef(null);
  const [map, setMap] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let created;
    try {
      created = new maplibregl.Map({
        container: boxRef.current,
        style: "https://tiles.openfreemap.org/styles/dark",
        center: [-123.13, 49.29],
        zoom: 12,
        cooperativeGestures: true,
      });
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    created.addControl(new maplibregl.NavigationControl({ showCompass: false }));
    created.addControl(
      new maplibregl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
      })
    );
    created.on("load", () => {
      // Make the water and the names stand out more than the plain dark style
      for (const layer of created.getStyle().layers) {
        if (layer.type === "fill" && layer["source-layer"] === "water") {
          created.setPaintProperty(layer.id, "fill-color", "#133c55");
        }
        if (layer.type === "symbol") {
          created.setPaintProperty(layer.id, "text-color", "#b4c3d1");
          created.setPaintProperty(layer.id, "text-halo-color", "#11151c");
        }
      }
      created.addSource("route", { type: "geojson", data: line([]) });
      created.addLayer({
        id: "route",
        type: "line",
        source: "route",
        filter: ["==", ["geometry-type"], "LineString"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#ff4b3e", "line-width": 5 },
      });
      created.addLayer({
        id: "ends",
        type: "circle",
        source: "route",
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-radius": 7,
          "circle-color": "#ffffff",
          "circle-stroke-color": "#ff4b3e",
          "circle-stroke-width": 4,
        },
      });
      setMap(created);
    });
    // Without the style there is no map at all; a single missing tile is fine
    created.on("error", ({ error }) => {
      console.error(error);
      if (!created.isStyleLoaded() && !created.getSource("route")) setFailed(true);
    });
    return () => {
      setMap(null);
      created.remove();
    };
  }, []);

  useEffect(() => {
    map?.getSource("route").setData(line(points));
  }, [map, points]);

  // Show the whole route, but don't move the map under someone who is drawing
  useEffect(() => {
    if (!map || drawing || !points.length) return;
    const bounds = points.reduce(
      (box, point) => box.extend(point),
      new maplibregl.LngLatBounds(points[0], points[0])
    );
    map.fitBounds(bounds, { padding: 50, maxZoom: 15 });
  }, [map, points, drawing]);

  useEffect(() => {
    if (!map || !drawing) return;
    const tap = ({ lngLat }) =>
      onTap([Number(lngLat.lng.toFixed(6)), Number(lngLat.lat.toFixed(6))]);
    map.on("click", tap);
    return () => map.off("click", tap);
  }, [map, drawing, onTap]);

  return (
    <div className={drawing ? "map drawing" : "map"}>
      <div ref={boxRef} />
      {failed && <p role="alert">The map couldn't load. Please try again later.</p>}
    </div>
  );
}
