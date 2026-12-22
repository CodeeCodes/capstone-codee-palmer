# Sprint

Running routes around Vancouver: 5K, 10K and a half marathon, plus routes you
draw yourself, a log of your runs and a countdown to your races.

Runs from a watch can be added from a GPX file, a TCX file or an Apple Health
export. The files are read in the browser and never uploaded.

Sprint started as my BrainStation final project with a Node.js, Express and
MongoDB server. It now runs entirely in the browser, and what you add is saved
on your own device. The original version is in the Git history.

Built with React, Vite and [MapLibre](https://maplibre.org). Maps come from
[OpenFreeMap](https://openfreemap.org) and weather from
[Open-Meteo](https://open-meteo.com). Neither needs a key.

You need Node 24, or 22.22.2 and up.

```
npm install
npm start
```

`npm test` runs the tests. Every push to `master` is tested and published to
GitHub Pages.
