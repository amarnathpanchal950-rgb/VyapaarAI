/**
 * Safe, deterministic tools for JARVIS:
 * - Date & Time awareness
 * - Safe recursive-descent math calculator (no eval)
 * - Live Weather via Open-Meteo (free, no key required)
 * - Web Search via DuckDuckGo Instant Answer API
 */

export function getCurrentDateTime(timeZone = "Asia/Kolkata") {
  const now = new Date();
  return {
    iso: now.toISOString(),
    formatted: now.toLocaleString("en-IN", {
      timeZone,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    timeZone,
  };
}

/**
 * Safe arithmetic parser supporting +, -, *, /, %, ^, decimals, and parentheses.
 */
export function evaluateMathExpression(expr: string): number {
  const tokens = expr.replace(/\s+/g, "").match(/(\d+(\.\d+)?|[+\-*/%^()])/g);
  if (!tokens || tokens.join("") !== expr.replace(/\s+/g, "")) {
    throw new Error("Invalid math expression.");
  }

  let pos = 0;

  function parseExpression(): number {
    let left = parseTerm();
    while (tokens![pos] === "+" || tokens![pos] === "-") {
      const op = tokens![pos++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      tokens![pos] === "*" ||
      tokens![pos] === "/" ||
      tokens![pos] === "%"
    ) {
      const op = tokens![pos++];
      const right = parsePower();
      if ((op === "/" || op === "%") && right === 0) {
        throw new Error("Division by zero.");
      }
      left = op === "*" ? left * right : op === "/" ? left / right : left % right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseFactor();
    if (tokens![pos] === "^") {
      pos++;
      return Math.pow(base, parsePower());
    }
    return base;
  }

  function parseFactor(): number {
    const tok = tokens![pos];
    if (tok === "+") {
      pos++;
      return parseFactor();
    }
    if (tok === "-") {
      pos++;
      return -parseFactor();
    }
    if (tok === "(") {
      pos++;
      const val = parseExpression();
      if (tokens![pos] !== ")") throw new Error("Mismatched parentheses.");
      pos++;
      return val;
    }
    if (tok && /^\d+(\.\d+)?$/.test(tok)) {
      pos++;
      return Number(tok);
    }
    throw new Error("Unexpected token in expression.");
  }

  const result = parseExpression();
  if (pos !== tokens.length) {
    throw new Error("Unexpected trailing characters.");
  }
  return result;
}

export async function fetchWeather(city: string) {
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      city
    )}&count=1&language=en&format=json`
  );
  const geoJson = (await geoRes.json()) as {
    results?: Array<{
      name: string;
      country?: string;
      latitude: number;
      longitude: number;
    }>;
  };

  const loc = geoJson.results?.[0];
  if (!loc) {
    return { error: `Could not find weather location for "${city}".` };
  }

  const wxRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m`
  );
  const wxJson = (await wxRes.json()) as {
    current?: {
      temperature_2m: number;
      relative_humidity_2m: number;
      wind_speed_10m: number;
    };
  };

  return {
    location: `${loc.name}${loc.country ? `, ${loc.country}` : ""}`,
    temperatureC: wxJson.current?.temperature_2m,
    humidityPercent: wxJson.current?.relative_humidity_2m,
    windKmh: wxJson.current?.wind_speed_10m,
  };
}

export async function searchWebInfo(query: string) {
  const res = await fetch(
    `https://api.duckduckgo.com/?q=${encodeURIComponent(
      query
    )}&format=json&no_html=1&skip_disambig=1`
  );
  const data = (await res.json()) as {
    Heading?: string;
    AbstractText?: string;
    AbstractURL?: string;
    RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
  };

  const snippet =
    data.AbstractText ||
    data.RelatedTopics?.find((t) => t.Text)?.Text ||
    "No instant summary found for that query.";

  return {
    heading: data.Heading || query,
    summary: snippet,
    sourceUrl: data.AbstractURL || data.RelatedTopics?.[0]?.FirstURL || "",
  };
}
