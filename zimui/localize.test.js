import assert from "node:assert/strict";
import test from "node:test";
import {
  browserLanguageCandidates,
  localizeStyle,
  localizedNameExpression,
} from "./localize.js";

test("browserLanguageCandidates expands regional tags and adds English", () => {
  assert.deepEqual(
    browserLanguageCandidates({
      languages: ["fr-CA", "de"],
      language: "en-US",
    }),
    ["fr-ca", "fr", "de", "en-us", "en"],
  );
});

test("browserLanguageCandidates handles missing navigator languages", () => {
  assert.deepEqual(browserLanguageCandidates({}), ["en"]);
});

test("localizedNameExpression tries the requested languages before fallbacks", () => {
  assert.deepEqual(localizedNameExpression(["fr-ca", "fr", "en"]), [
    "coalesce",
    ["get", "name:fr-ca"],
    ["get", "name:fr"],
    ["get", "name:en"],
    ["get", "name:latin"],
    ["get", "name"],
  ]);
});

test("localizeStyle localizes name labels but not shields", () => {
  const style = {
    layers: [
      {
        id: "label_city",
        type: "symbol",
        layout: {
          "text-field": ["coalesce", ["get", "name_en"], ["get", "name"]],
          "text-size": 12,
        },
      },
      {
        id: "highway-shield",
        type: "symbol",
        layout: { "text-field": ["to-string", ["get", "ref"]] },
      },
      {
        id: "water",
        type: "fill",
        layout: {},
      },
    ],
  };

  const localized = localizeStyle(style, ["de"]);

  assert.deepEqual(
    localized.layers[0].layout["text-field"],
    localizedNameExpression(["de"]),
  );
  assert.equal(localized.layers[0].layout["text-size"], 12);
  assert.deepEqual(localized.layers[1].layout["text-field"], [
    "to-string",
    ["get", "ref"],
  ]);
  assert.deepEqual(localized.layers[2], style.layers[2]);

  // The input style is not mutated.
  assert.deepEqual(style.layers[0].layout["text-field"], [
    "coalesce",
    ["get", "name_en"],
    ["get", "name"],
  ]);
});
