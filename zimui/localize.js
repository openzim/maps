/**
 * Return language tags to try for map labels, most specific first.
 *
 * Examples:
 *   navigator.languages = ["fr-CA", "fr", "en-US"]
 *   => ["fr-ca", "fr", "en-us", "en"]
 *
 * @param {Pick<Navigator, "language" | "languages">} [navigatorLike]
 * @returns {string[]}
 */
export function browserLanguageCandidates(
  navigatorLike = globalThis.navigator,
) {
  const languages = [
    ...(navigatorLike?.languages ?? []),
    navigatorLike?.language,
  ].filter(Boolean);

  const result = [];
  const add = (language) => {
    const tag = language.toLowerCase();
    if (!result.includes(tag)) {
      result.push(tag);
    }
    const base = tag.split("-")[0];
    if (!result.includes(base)) {
      result.push(base);
    }
  };

  for (const language of languages) {
    add(language);
  }
  if (!result.includes("en")) {
    result.push("en");
  }
  return result;
}

/**
 * Build a MapLibre text-field expression that prefers the requested languages.
 *
 * Falls back to English, then the Latin transliteration, then the local name.
 *
 * @param {string[]} languages
 * @returns {Array<unknown>}
 */
export function localizedNameExpression(languages) {
  const candidates = [];
  const add = (key) => {
    if (!candidates.includes(key)) {
      candidates.push(key);
    }
  };

  for (const language of languages) {
    add(`name:${language}`);
    add(`name:${language.split("-")[0]}`);
  }
  add("name:en");
  add("name:latin");
  add("name");

  return ["coalesce", ...candidates.map((key) => ["get", key])];
}

/** Return true when a text-field expression is a place/feature name label. */
function isNameField(textField) {
  return JSON.stringify(textField).includes('"name');
}

/**
 * Replace name labels in a MapLibre style with browser-localized expressions.
 *
 * Shields, housenumbers, and other non-name labels are left untouched.
 *
 * @param {object} style
 * @param {string[]} [languages]
 * @returns {object}
 */
export function localizeStyle(style, languages = browserLanguageCandidates()) {
  const layers = (style.layers ?? []).map((layer) => {
    const textField = layer.layout?.["text-field"];
    if (layer.type === "symbol" && textField && isNameField(textField)) {
      return {
        ...layer,
        layout: {
          ...layer.layout,
          "text-field": localizedNameExpression(languages),
        },
      };
    }
    return layer;
  });

  return { ...style, layers };
}
