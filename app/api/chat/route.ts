
const DEFAULT_INSTRUCTIONS = `
You are AgentSphere, a helpful AI assistant.
Give clear, concise and accurate answers.
Do not invent information.
Do not use LaTeX or boxed mathematical notation.
Use plain text for mathematical expressions.
`;

type WeatherApiResponse = {
  success?: boolean;
  error?: string;
  location?: {
    name: string;
    region: string;
    country: string;
  };
  current?: {
    time: string;
    temperatureC: number;
    feelsLikeC: number | null;
    humidityPercent: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
    description: string;
  };
  today?: {
    date: string;
    maximumC: number | null;
    minimumC: number | null;
    rainProbabilityPercent: number | null;
  };
};

// Detect weather-related questions.
function isWeatherQuestion(message: string): boolean {
  return /\b(weather|temperature|forecast|rain|raining|humidity|wind|sunny|cloudy)\b/i.test(
    message
  );
}

// Detect calculator-related questions.
function isCalculatorQuestion(message: string): boolean {
  return (
    /\b(calculate|compute|evaluate|calculator|multiply|multiplied|times|divide|divided|plus|minus|subtract|addition|multiplication)\b/i.test(
      message
    ) ||
    /(?:\d[\d,]*(?:\.\d+)?\s*[+\-*/×÷^%]\s*\d)/i.test(message) ||
    /(?:\d)\s*x\s*(?:\d)/i.test(message)
  );
}

// Convert normal English math instructions into arithmetic symbols.
function normalizeMath(message: string): string {
  let expression = message.toLowerCase();

  expression = expression.replace(/,/g, "");
  expression = expression.replace(/×/g, " * ");
  expression = expression.replace(/÷/g, " / ");

  expression = expression.replace(
    /\bmultiply\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/g,
    "$1 * $2"
  );

  expression = expression.replace(
    /\bdivide\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/g,
    "$1 / $2"
  );

  expression = expression.replace(
    /\bsubtract\s+(-?\d+(?:\.\d+)?)\s+from\s+(-?\d+(?:\.\d+)?)/g,
    "$2 - $1"
  );

  expression = expression.replace(
    /\badd\s+(-?\d+(?:\.\d+)?)\s+and\s+(-?\d+(?:\.\d+)?)/g,
    "$1 + $2"
  );

  expression = expression.replace(
    /\bmultiplied by\b|\btimes\b|\bmultiply by\b/g,
    " * "
  );

  expression = expression.replace(
    /\bdivided by\b/g,
    " / "
  );

  expression = expression.replace(
    /\bplus\b|\badded to\b/g,
    " + "
  );

  expression = expression.replace(
    /\bminus\b|\bsubtracted by\b/g,
    " - "
  );

  expression = expression.replace(
    /\bto the power of\b|\braised to\b|\bpower of\b/g,
    " ^ "
  );

  expression = expression.replace(
    /\b(calculate|compute|evaluate|what is|what's|whats|please|find|the result of|the answer is)\b/g,
    " "
  );

  expression = expression.replace(/(\d)\s*x\s*(?=\d)/g, "$1 * ");

  return expression;
}

// Read only valid arithmetic tokens.
// No eval() or arbitrary JavaScript execution is used.
function tokenize(expression: string): string[] {
  const tokens: string[] = [];
  let index = 0;

  while (index < expression.length) {
    const remaining = expression.slice(index);

    if (/^\s+/.test(remaining)) {
      index += remaining.match(/^\s+/)![0].length;
      continue;
    }

    const number = remaining.match(/^(?:\d+(?:\.\d*)?|\.\d+)/);

    if (number) {
      tokens.push(number[0]);
      index += number[0].length;
    } else if ("+-*/%^()".includes(expression[index])) {
      tokens.push(expression[index]);
      index++;
    } else {
      if (tokens.length === 0) {
        index++;
        continue;
      }
      break;
    }

    if (tokens.length > 100) {
      throw new Error("Mathematical expression is too long.");
    }
  }

  if (!tokens.some((token) => "+-*/%^".includes(token) && token.length === 1)) {
    throw new Error(
      "Please provide a valid calculation, such as 125 multiplied by 48."
    );
  }

  return tokens;
}

// Safe arithmetic evaluator using a recursive-descent parser.
function evaluateMath(expression: string): number {
  const tokens = tokenize(expression);
  let position = 0;

  const peek = () => tokens[position];

  function check(value: number): number {
    if (!Number.isFinite(value)) {
      throw new Error("Calculation produced an invalid result.");
    }

    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      throw new Error("The result is too large for an exact calculation.");
    }

    return value;
  }

  function parsePrimary(): number {
    const token = peek();

    if (token === "(") {
      position++;

      const value = parseAddSub();

      if (peek() !== ")") {
        throw new Error("Missing closing parenthesis.");
      }

      position++;
      return value;
    }

    if (
      token === undefined ||
      !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)
    ) {
      throw new Error("Invalid mathematical expression.");
    }

    position++;
    return Number(token);
  }

  function parsePower(): number {
    const base = parsePrimary();

    if (peek() === "^") {
      position++;
      const exponent = parseUnary();

      if (Math.abs(exponent) > 1000) {
        throw new Error("Exponent is too large.");
      }

      return check(Math.pow(base, exponent));
    }

    return base;
  }

  function parseUnary(): number {
    if (peek() === "+") {
      position++;
      return parseUnary();
    }

    if (peek() === "-") {
      position++;
      return -parseUnary();
    }

    return parsePower();
  }

  function parseMultiplyDivide(): number {
    let value = parseUnary();

    while (["*", "/", "%"].includes(peek() ?? "")) {
      const operator = peek();
      position++;

      const next = parseUnary();

      if ((operator === "/" || operator === "%") && next === 0) {
        throw new Error("Division by zero is not allowed.");
      }

      if (operator === "*") value *= next;
      if (operator === "/") value /= next;
      if (operator === "%") value %= next;

      value = check(value);
    }

    return value;
  }

  function parseAddSub(): number {
    let value = parseMultiplyDivide();

    while (peek() === "+" || peek() === "-") {
      const operator = peek();
      position++;

      const next = parseMultiplyDivide();

      value = operator === "+" ? value + next : value - next;
      value = check(value);
    }

    return value;
  }

  const result = parseAddSub();

  if (position !== tokens.length) {
    throw new Error("Could not understand the entire calculation.");
  }

  return check(result);
}

function formatNumber(value: number): string {
  const rounded = Number(value.toPrecision(12));

  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 10,
  }).format(rounded);
}

function getDisplayExpression(expression: string): string {
  return expression
    .replace(/\*/g, " × ")
    .replace(/\//g, " ÷ ")
    .replace(/\+/g, " + ")
    .replace(/-/g, " − ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractCity(message: string): string {
  const match = message.match(
    /\b(?:in|for|at)\s+([a-zA-Z][a-zA-Z\s-]{1,50})/i
  );

  if (!match) return "Prayagraj";

  const city = match[1]
    .split(/\b(?:today|tomorrow|now|currently|please|right now)\b/i)[0]
    .replace(/[?.!,;].*$/, "")
    .trim();

  return city || "Prayagraj";
}

export async function POST(request: Request) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (typeof body !== "object" || body === null) {
      return Response.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const payload = body as Record<string, unknown>;
    const message = payload.message;
    const instructions = payload.instructions;

    if (typeof message !== "string" || !message.trim()) {
      return Response.json(
        { error: "Please provide a message." },
        { status: 400 }
      );
    }

    if (message.length > 6000) {
      return Response.json(
        { error: "Message is too long." },
        { status: 400 }
      );
    }

    if (
      instructions !== undefined &&
      (typeof instructions !== "string" || instructions.length > 6000)
    ) {
      return Response.json(
        { error: "Invalid agent instructions." },
        { status: 400 }
      );
    }

    const trimmedMessage = message.trim();

    const ollamaUrl = (
      process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434"
    ).replace(/\/+$/, "");

    const model = process.env.OLLAMA_MODEL || "qwen3:1.7b";

    // CALCULATOR: Return the exact result without asking the AI
    // to recalculate or generate unnecessary mathematical explanations.
    if (
      isCalculatorQuestion(trimmedMessage) &&
      !isWeatherQuestion(trimmedMessage)
    ) {
      const normalized = normalizeMath(trimmedMessage);
      const tokens = tokenize(normalized);
      const expression = tokens.join(" ");

      const result = evaluateMath(normalized);

      return Response.json({
        success: true,
        provider: "AgentSphere Calculator",
        model: "Local deterministic calculator",
        toolsUsed: ["calculator"],
        reply: `${getDisplayExpression(expression)} = ${formatNumber(result)}`,
      });
    }

    const agentInstructions =
      typeof instructions === "string" && instructions.trim()
        ? instructions.trim()
        : DEFAULT_INSTRUCTIONS;

    let weatherData: WeatherApiResponse | null = null;

    // WEATHER: Reuse the existing working Weather API route.
    if (isWeatherQuestion(trimmedMessage)) {
      const city = extractCity(trimmedMessage);
      const weatherUrl = new URL("/api/weather", request.url);

      weatherUrl.searchParams.set("city", city);

      const weatherResponse = await fetch(weatherUrl, {
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      });

      weatherData =
        (await weatherResponse.json().catch(() => null)) as WeatherApiResponse | null;

      if (!weatherResponse.ok || !weatherData?.success) {
        return Response.json(
          {
            error:
              weatherData?.error ||
              "Unable to retrieve live weather.",
          },
          { status: 502 }
        );
      }
    }

    const finalInstructions = `
${agentInstructions}

RESPONSE RULES:
- Answer clearly and concisely.
- Give the direct answer first.
- Do not use LaTeX, dollar signs or boxed mathematical notation.
- Use plain text for mathematical expressions.
- Never invent factual information.

${
  weatherData
    ? `LIVE WEATHER DATA:
${JSON.stringify(weatherData, null, 2)}

Use these actual weather readings. Do not invent any values.
Mention the location and observation time.
Distinguish current conditions from today's forecast.`
    : ""
}
`;

    const ollamaResponse = await fetch(`${ollamaUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: finalInstructions,
          },
          {
            role: "user",
            content: trimmedMessage,
          },
        ],
        stream: false,
        think: false,
        keep_alive: "10m",
        options: {
          temperature: 0.3,
          num_predict: 500,
        },
      }),
      signal: AbortSignal.timeout(120000),
      cache: "no-store",
    });

    const result = (await ollamaResponse.json().catch(() => null)) as {
      message?: { content?: string };
      error?: string;
    } | null;

    if (!ollamaResponse.ok) {
      return Response.json(
        {
          error:
            result?.error ||
            "Local AI request failed. Check that Ollama is running.",
        },
        { status: 502 }
      );
    }

    const reply = result?.message?.content;

    if (typeof reply !== "string" || !reply.trim()) {
      return Response.json(
        { error: "The local AI returned an empty response." },
        { status: 502 }
      );
    }

    return Response.json({
      success: true,
      provider: "Ollama (Local AI)",
      model,
      toolsUsed: weatherData ? ["weather"] : [],
      reply: reply.trim(),
    });
  } catch (error: unknown) {
    console.error(
      "AgentSphere local AI error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return Response.json(
      {
        error:
          error instanceof Error && error.name === "TimeoutError"
            ? "The local AI request timed out."
            : error instanceof Error
              ? error.message
              : "An unexpected local AI error occurred.",
      },
      { status: 502 }
    );
  }
}
