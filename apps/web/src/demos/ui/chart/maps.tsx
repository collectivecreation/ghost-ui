import { tooltip } from "@tanstack/charts/tooltip";
import type { ComponentType } from "react";
import { defineChart } from "@tanstack/charts";
import { geoShape } from "@tanstack/charts/geo";
import { geoEquirectangular, geoInterpolate } from "d3-geo";
import type { Feature, FeatureCollection, Geometry, Point, LineString } from "geojson";
import { Chart } from "@/components/ui/chart";
import { ChartFrame, colors, Legend } from "./shared";
import atlasJson from "./countries.geo.json";

type CountryProperties = { id: string; name: string; requests?: number | null; requestsBand?: string };
type CountryFeature = Feature<Geometry, CountryProperties>;
type CountryCollection = FeatureCollection<Geometry, CountryProperties>;
const countryCollection = atlasJson as CountryCollection;
export const countryFeatures = countryCollection.features;

const regionalRequests = new Map<string, number>([
  ["840", 100000], ["276", 84000], ["250", 68000], ["826", 61000], ["392", 54000],
  ["036", 46000], ["076", 42000], ["124", 39000], ["356", 31000], ["702", 25000],
]);
export const regionalCountryRows: CountryFeature[] = countryFeatures.map(feature => ({
  ...feature,
  properties: {
    ...feature.properties,
    requests: regionalRequests.get(feature.properties.id) ?? null,
    requestsBand: (() => {
      const requests = regionalRequests.get(feature.properties.id);
      if (requests === undefined) return "unmeasured";
      if (requests <= 40000) return "0–40k";
      if (requests <= 60000) return "40–60k";
      if (requests <= 80000) return "60–80k";
      return "80–100k";
    })(),
  },
}));
export const measuredCountries = regionalCountryRows.filter(feature => feature.properties.requests !== null);
export const unmeasuredCountries = regionalCountryRows.filter(feature => feature.properties.requests === null);
const regionalMapOptions = {
  projection: { type: geoEquirectangular, fit: countryCollection, inset: 12 },
  stroke: "var(--background-primary)",
  strokeWidth: 0.45,
} as const;
export const choroplethDefinition = defineChart({
  marks: [
    geoShape(unmeasuredCountries, { ...regionalMapOptions, fill: "var(--muted)" }),
    geoShape(measuredCountries, { ...regionalMapOptions, color: feature => feature.properties.requestsBand ?? "unmeasured", fillOpacity: 0.9 }),
  ],
  scales: { x: null, y: null },
  color: { domain: ["0–40k", "40–60k", "60–80k", "80–100k"], range: ["var(--color-data-sky-soft)","var(--color-data-sky)","color-mix(in srgb, var(--color-data-sky-strong) 60%, var(--background-primary))","var(--color-data-sky-strong)"] },
  guides: false,
  margin: 0,
}, { tooltip: { use: tooltip, content: points => { const country = points[0]?.datum; return country ? { title: country.properties.name, rows: [{ label: "Requests", value: country.properties.requests == null ? "Not measured" : country.properties.requests.toLocaleString("en-US") }, { label: "Range", value: country.properties.requestsBand ?? "Unmeasured" }] } : { rows: [] }; } } });

export const latencySites = [
  { id: "us-west", name: "US West", longitude: -122.33, latitude: 47.61, latency: 42 },
  { id: "eu", name: "EU", longitude: 8.68, latitude: 50.11, latency: 68 },
  { id: "singapore", name: "Singapore", longitude: 103.82, latitude: 1.35, latency: 91 },
  { id: "sydney", name: "Sydney", longitude: 151.21, latitude: -33.87, latency: 57 },
] as const;
const siteFeatures: Feature<Point, (typeof latencySites)[number]>[] = latencySites.map(site => ({
  type: "Feature", id: site.id, properties: site, geometry: { type: "Point", coordinates: [site.longitude, site.latitude] },
}));
export const bubbleMapDefinition = defineChart({
  marks: [
    geoShape(countryFeatures, { projection: { type: geoEquirectangular, fit: countryCollection, inset: 12 }, fill: "var(--background-primary)", stroke: "var(--border)", strokeWidth: 0.5 }),
    geoShape(siteFeatures, { projection: { type: geoEquirectangular, fit: countryCollection, inset: 12 }, r: site => site.properties.latency, rScale: value => Math.sqrt(value) * 1.1, fill: colors[0]!, fillOpacity: 0.4, stroke: colors[0]!, strokeWidth: 1.5 }),
  ],
  scales: { x: null, y: null },
  guides: false,
  margin: 0,
}, { tooltip: { use: tooltip, content: points => {
  const place = points[0]?.datum.properties;
  if (!place) return { rows: [] };
  return { title: place.name, rows: "latency" in place ? [{ label: "Median latency", value: `${place.latency} ms` }, { label: "Latitude", value: place.latitude.toFixed(2) }, { label: "Longitude", value: place.longitude.toFixed(2) }] : [{ label: "Latency", value: "Not measured" }] };
} } });

export const routingRegions = [
  { id: "us-west", name: "US West", longitude: -122.33, latitude: 47.61 },
  { id: "eu", name: "EU", longitude: 8.68, latitude: 50.11 },
  { id: "singapore", name: "Singapore", longitude: 103.82, latitude: 1.35 },
  { id: "sydney", name: "Sydney", longitude: 151.21, latitude: -33.87 },
] as const;
export const routingFlows = [
  { id: "west-eu", source: "us-west", target: "eu", requests: 420 },
  { id: "eu-singapore", source: "eu", target: "singapore", requests: 310 },
  { id: "singapore-sydney", source: "singapore", target: "sydney", requests: 190 },
  { id: "west-singapore", source: "us-west", target: "singapore", requests: 280 },
] as const;
const regionById = new Map(routingRegions.map(region => [region.id, region] as const));
export const routeFeatures: Feature<LineString, (typeof routingFlows)[number]>[] = routingFlows.map(flow => {
  const source = regionById.get(flow.source)!;
  const target = regionById.get(flow.target)!;
  const interpolate = geoInterpolate([source.longitude, source.latitude], [target.longitude, target.latitude]);
  const coordinates = Array.from({ length: 41 }, (_, index) => interpolate(index / 40));
  return { type: "Feature", id: flow.id, properties: flow, geometry: { type: "LineString", coordinates } };
});
const lightRoutes = routeFeatures.filter(route => route.properties.requests <= 300);
const mediumRoutes = routeFeatures.filter(route => route.properties.requests > 300 && route.properties.requests <= 350);
const heavyRoutes = routeFeatures.filter(route => route.properties.requests > 350);
const worldProjection = { type: geoEquirectangular, fit: countryCollection, inset: 12 } as const;
export const flowMapDefinition = defineChart({
  marks: [
    geoShape(countryFeatures, { projection: worldProjection, fill: "var(--background-primary)", stroke: "var(--border)", strokeWidth: 0.5 }),
    geoShape(lightRoutes, { projection: worldProjection, stroke: colors[0]!, strokeWidth: 2.5, strokeOpacity: 0.55, fill: "none" }),
    geoShape(mediumRoutes, { projection: worldProjection, stroke: colors[0]!, strokeWidth: 3.5, strokeOpacity: 0.68, fill: "none" }),
    geoShape(heavyRoutes, { projection: worldProjection, stroke: colors[0]!, strokeWidth: 4.5, strokeOpacity: 0.8, fill: "none" }),
    geoShape(siteFeatures, { projection: worldProjection, r: 3.5, fill: colors[0]!, stroke: "var(--background-primary)", strokeWidth: 1 }),
  ],
  scales: { x: null, y: null },
  guides: false,
  margin: 0,
}, { tooltip: { use: tooltip, content: points => {
  const place = points[0]?.datum.properties;
  if (!place) return { rows: [] };
  if ("source" in place) return { title: `${regionById.get(place.source)?.name ?? place.source} → ${regionById.get(place.target)?.name ?? place.target}`, rows: [{ label: "Requests", value: place.requests.toLocaleString("en-US") }] };
  return { title: place.name, rows: "latency" in place ? [{ label: "Median latency", value: `${place.latency} ms` }] : [] };
} } });

export function ChoroplethExample() {
  return <ChartFrame slug="choropleth" note={<>Unmeasured regions use a neutral fill. <a href="https://github.com/topojson/world-atlas">Map data: Natural Earth</a></>}>
    <Legend items={[{ label: "0–40k", color: "var(--color-data-sky-soft)" }, { label: "80–100k", color: "var(--color-data-sky-strong)" }, { label: "No measurement", color: "var(--muted)" }]} />
    <Chart definition={choroplethDefinition} ariaLabel="World map of regional support agent request volume, with missing measurements shown separately" height={324} />
  </ChartFrame>;
}
export function BubbleMapExample() {
  return <ChartFrame slug="bubble-map" note={<>Circle area represents median response latency. <a href="https://github.com/topojson/world-atlas">Map data: Natural Earth</a></>}>
    <Chart definition={bubbleMapDefinition} ariaLabel="Provider median response latency at US West, Europe, Singapore and Sydney; bubble area represents milliseconds" height={324} />
  </ChartFrame>;
}
export function FlowMapExample() {
  return <ChartFrame slug="flow-map" note={<>Line width represents routed requests. <a href="https://github.com/topojson/world-atlas">Map data: Natural Earth</a></>}>
    <Chart definition={flowMapDefinition} ariaLabel="Great-circle routes carrying support agent requests between US West, Europe, Singapore and Sydney" height={324} />
  </ChartFrame>;
}

export const mapExamples: Record<string, ComponentType> = {
  choropleth: ChoroplethExample, "bubble-map": BubbleMapExample, "flow-map": FlowMapExample,
};
