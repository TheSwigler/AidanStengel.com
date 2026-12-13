/**
 * Kitchen API: turns a screenshot, photo, PDF, web link or pasted text into a
 * structured recipe, using Claude. Runs as a Cloudflare Worker.
 *
 * POST /parse
 *   Authorization: Bearer <Supabase access token of a signed-in user>
 *   { "kind": "files", "files": [{ "media_type": "image/jpeg", "data": "<base64>" }] }
 *   { "kind": "url",   "url": "https://..." }
 *   { "kind": "text",  "text": "..." }
 * -> { "recipe": Recipe, "source_url"?: string, "image_url"?: string }
 *
 * Secrets (wrangler secret put): ANTHROPIC_API_KEY
 * Vars (wrangler.toml): SUPABASE_URL, SUPABASE_ANON_KEY, ALLOWED_ORIGINS
 */
import Anthropic from "@anthropic-ai/sdk";

export interface Env {
  ANTHROPIC_API_KEY: string;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  ALLOWED_ORIGINS: string; // comma separated
}

const MODEL = "claude-opus-5-5";
const MAX_FILES = 8;
const MAX_BODY_BYTES = 30 * 1024 * 1024;
const MAX_PAGE_CHARS = 80_000;

export const CATEGORIES = [
  "Produce",
  "Meat & Seafood",
  "Dairy & Eggs",
  "Bakery",
  "Pantry",
  "Spices & Seasonings",
  "Canned & Jarred",
  "Frozen",
  "Beverages",
  "Other",
] as const;

const RECIPE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "is_recipe", "title", "description", "servings", "prep_time", "cook_time",
    "total_time", "ingredients", "steps", "tags", "notes", "source_name",
  ],
  properties: {
    is_recipe: { type: "boolean", description: "false if the input does not contain a recipe" },
    title: { type: "string" },
    description: { type: "string", description: "One or two sentences, or empty" },
    servings: { type: "string", description: "e.g. \"4\" or \"12 cookies\"; empty if unknown" },
    prep_time: { type: "string", description: "e.g. \"15 min\"; empty if unknown" },
    cook_time: { type: "string" },
    total_time: { type: "string" },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["section", "original", "item", "quantity", "unit", "preparation", "category", "pantry_staple"],
        properties: {
          section: { type: "string", description: "Sub-heading such as \"For the sauce\", or empty" },
          original: { type: "string", description: "The full ingredient line as written" },
          item: { type: "string", description: "What to buy, as a short grocery-list name: \"yellow onion\", \"chicken thighs\"" },
          quantity: { type: "string", description: "Amount as written, e.g. \"1 1/2\", \"2-3\"; empty if none" },
          unit: { type: "string", description: "e.g. \"cup\", \"tbsp\", \"lb\", \"clove\"; empty if none" },
          preparation: { type: "string", description: "e.g. \"finely diced\"; empty if none" },
          category: { type: "string", enum: [...CATEGORIES] },
          pantry_staple: { type: "boolean", description: "true for things most kitchens already have: salt, pepper, oil, water, flour, sugar" },
        },
      },
    },
    steps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["section", "text"],
        properties: {
          section: { type: "string", description: "Sub-heading, or empty" },
          text: { type: "string" },
        },
      },
    },
    tags: { type: "array", items: { type: "string" }, description: "3-6 short lowercase tags: cuisine, meal, main ingredient, diet" },
    notes: { type: "string", description: "Tips, substitutions or storage notes from the source; empty if none" },
    source_name: { type: "string", description: "Website, cookbook or author if shown; empty if unknown" },
  },
} as const;

const SYSTEM = `You turn recipes into clean, structured data for a family recipe book and grocery list.

The input may be screenshots (possibly several, of one recipe that continues across them), a photo of a cookbook page or a handwritten card, a PDF, a web page's recipe data, or pasted text.

- Copy ingredients and steps faithfully. Do not invent quantities, steps or ingredients that are not in the source. Fix obvious OCR errors only.
- Leave out page clutter: ads, life stories, comments, nutrition boilerplate, "jump to recipe" links.
- Keep the original units. Write fractions as plain text, e.g. "1 1/2".
- "item" is the grocery-list name: what someone would look for in a store, without amounts or preparation ("2 cloves garlic, minced" -> item "garlic", quantity "2", unit "clove", preparation "minced").
- If an ingredient is a sub-recipe made from other listed ingredients, mark it pantry_staple true so it is not bought twice.
- If there is no recipe in the input, set is_recipe to false and leave the other fields empty.`;

type ParseBody =
  | { kind: "files"; files: { media_type: string; data: string }[] }
  | { kind: "url"; url: string }
  | { kind: "text"; text: string };

class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const cors = corsHeaders(req, env);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(req.url);
    try {
      if (url.pathname === "/health") return json({ ok: true }, 200, cors);
      if (url.pathname !== "/parse" || req.method !== "POST") {
        throw new HttpError(404, "not_found", "Not found");
      }
      await requireUser(req, env);

      const len = Number(req.headers.get("content-length") || 0);
      if (len > MAX_BODY_BYTES) throw new HttpError(413, "too_large", "That upload is too big. Try fewer or smaller files.");
      const body = (await req.json()) as ParseBody;

      const result = await parse(body, env);
      return json(result, 200, cors);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.code, message: err.message }, err.status, cors);
      if (err instanceof Anthropic.RateLimitError) {
        return json({ error: "busy", message: "The recipe reader is busy. Try again in a minute." }, 429, cors);
      }
      if (err instanceof Anthropic.APIError) {
        console.error("Claude API error", err.status, err.message);
        return json({ error: "ai_error", message: "The recipe reader had a problem. Try again." }, 502, cors);
      }
      console.error(err);
      return json({ error: "server_error", message: "Something went wrong." }, 500, cors);
    }
  },
};

async function parse(body: ParseBody, env: Env) {
  const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  let source_url: string | undefined;
  let image_url: string | undefined;

  if (body.kind === "files") {
    const files = (body.files || []).slice(0, MAX_FILES);
    if (!files.length) throw new HttpError(400, "bad_request", "No files were sent.");
    for (const f of files) {
      if (f.media_type === "application/pdf") {
        content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } });
      } else if (["image/jpeg", "image/png", "image/gif", "image/webp"].includes(f.media_type)) {
        content.push({
          type: "image",
          source: { type: "base64", media_type: f.media_type as "image/jpeg", data: f.data },
        });
      } else {
        throw new HttpError(400, "bad_type", "Only photos, screenshots and PDFs can be read.");
      }
    }
    content.push({ type: "text", text: files.length > 1 ? "These files are parts of one recipe. Extract it." : "Extract the recipe." });
  } else if (body.kind === "url") {
    const page = await fetchRecipePage(body.url);
    source_url = page.url;
    image_url = page.image;
    content.push({
      type: "text",
      text: `Web page: ${page.url}\n\n${page.recipeJson ? "Recipe data found on the page (schema.org JSON-LD):" : "Page text:"}\n\n${page.text}\n\nExtract the recipe.`,
    });
  } else if (body.kind === "text") {
    const text = (body.text || "").trim();
    if (!text) throw new HttpError(400, "bad_request", "Paste some recipe text first.");
    content.push({ type: "text", text: `${text.slice(0, MAX_PAGE_CHARS)}\n\nExtract the recipe.` });
  } else {
    throw new HttpError(400, "bad_request", "Unknown input.");
  }

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: RECIPE_SCHEMA } },
    system: SYSTEM,
    messages: [{ role: "user", content }],
  });

  if (response.stop_reason === "refusal") {
    throw new HttpError(422, "refused", "The recipe reader couldn't process that one.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new HttpError(422, "too_long", "That recipe was too long to read in one go. Try fewer pages.");
  }
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new HttpError(502, "ai_error", "The recipe reader returned nothing.");

  const recipe = JSON.parse(text.text);
  if (!recipe.is_recipe) {
    throw new HttpError(422, "no_recipe", "I couldn't find a recipe in that. Try a clearer screenshot or paste the text.");
  }
  return { recipe, source_url, image_url };
}

/** Fetch a recipe web page. Prefers the schema.org Recipe JSON-LD most recipe sites embed. */
async function fetchRecipePage(raw: string) {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new HttpError(400, "bad_url", "That doesn't look like a link.");
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new HttpError(400, "bad_url", "That doesn't look like a link.");

  let res: Response;
  try {
    res = await fetch(u.toString(), {
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cf: { cacheTtl: 3600 },
    } as RequestInit);
  } catch {
    throw new HttpError(422, "fetch_failed", "I couldn't open that link. Take a screenshot of the recipe or paste the text instead.");
  }
  if (!res.ok) {
    throw new HttpError(422, "fetch_failed", `That site blocked me (${res.status}). Take a screenshot of the recipe or paste the text instead.`);
  }
  const html = (await res.text()).slice(0, 3_000_000);
  const finalUrl = res.url || u.toString();

  const recipeLd = findRecipeJsonLd(html);
  const ogImage = matchMeta(html, "og:image");
  if (recipeLd) {
    const img = pickImage(recipeLd.image) || ogImage;
    return { url: finalUrl, recipeJson: true, text: JSON.stringify(trimLd(recipeLd)).slice(0, MAX_PAGE_CHARS), image: safeHttps(img, finalUrl) };
  }

  const text = htmlToText(html);
  if (text.length < 200) {
    throw new HttpError(422, "fetch_failed", "That page didn't have readable recipe text (videos and social posts often don't). Take a screenshot or paste the text instead.");
  }
  return { url: finalUrl, recipeJson: false, text: text.slice(0, MAX_PAGE_CHARS), image: safeHttps(ogImage, finalUrl) };
}

function findRecipeJsonLd(html: string): Record<string, unknown> | null {
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    let data: unknown;
    try {
      data = JSON.parse(m[1].trim());
    } catch {
      continue;
    }
    const found = searchRecipe(data);
    if (found) return found;
  }
  return null;
}

function searchRecipe(node: unknown): Record<string, unknown> | null {
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = searchRecipe(n);
      if (r) return r;
    }
    return null;
  }
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const t = o["@type"];
    if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) return o;
    if (o["@graph"]) return searchRecipe(o["@graph"]);
  }
  return null;
}

/** Drop bulky fields Claude does not need (reviews, nutrition, video). */
function trimLd(o: Record<string, unknown>) {
  const keep = ["name", "description", "recipeYield", "prepTime", "cookTime", "totalTime", "recipeIngredient", "recipeInstructions", "recipeCategory", "recipeCuisine", "keywords", "author", "publisher"];
  const out: Record<string, unknown> = {};
  for (const k of keep) if (o[k] !== undefined) out[k] = o[k];
  return out;
}

function pickImage(img: unknown): string | undefined {
  if (!img) return;
  if (typeof img === "string") return img;
  if (Array.isArray(img)) return pickImage(img[0]);
  if (typeof img === "object" && img && "url" in img) return String((img as { url: unknown }).url);
}

function matchMeta(html: string, prop: string) {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']+)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${prop}["']`, "i");
  return (html.match(re) || html.match(re2))?.[1];
}

function safeHttps(src: string | undefined, base: string) {
  if (!src) return undefined;
  try {
    const u = new URL(decodeEntities(src), base);
    return u.protocol === "https:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

function htmlToText(html: string) {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|iframe|header|footer|nav|form)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(br|\/p|\/li|\/h\d|\/div|\/tr)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

function decodeEntities(s: string) {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

/** Only signed-in users of the app can use the reader, so nobody else runs up the bill. */
async function requireUser(req: Request, env: Env) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) throw new HttpError(401, "signed_out", "Sign in first.");
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_ANON_KEY },
  });
  if (!res.ok) throw new HttpError(401, "signed_out", "Your sign-in expired. Sign in again.");
  return (await res.json()) as { id: string; email?: string };
}

function corsHeaders(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : allowed[0] || "",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(data: unknown, status: number, headers: Record<string, string>) {
  return new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type": "application/json" } });
}
