# Kitchen: setup

The Kitchen app (aidanstengel.com/kitchen) is a shared recipe book and grocery list. You add a recipe from a screenshot, photo, PDF, link or pasted text; Claude reads it; you check it over, save it, and tick which ingredients go on the list. Everyone in your household sees the same list, live.

Three parts:

| Part | Where | What it does |
|---|---|---|
| The app | `kitchen/` (GitHub Pages) | The screens. Plain HTML/JS, no build step. |
| Database + sign-in | Supabase (free tier) | Accounts, households, recipes, list. |
| Recipe reader | `kitchen-api/` (Cloudflare Worker, free tier) | Sends the recipe to Claude and returns clean data. Holds the Claude API key. |

Until `kitchen/config.js` is filled in, the app runs in **demo mode**: data stays in that browser, and only "Write it yourself" and "Try a sample" work.

## 1. Supabase (about 10 minutes)

1. Create a project at supabase.com.
2. **SQL Editor → New query**: paste all of `kitchen-api/supabase.sql` and click Run.
3. **Authentication → URL Configuration**: set Site URL to `https://aidanstengel.com/kitchen/` and add the same to Redirect URLs.
4. **Authentication → Email Templates → Magic Link**: add the code to the email so people can type it into the installed app (links open in the browser, not the home-screen app). For example, add this line:
   `<p>Or enter this code: <b>{{ .Token }}</b></p>`
5. **Project Settings → API**: copy the Project URL and the `anon` `public` key.

Supabase's built-in email is rate-limited (a few emails an hour). That's fine for two people; for more, add your own SMTP under Authentication → SMTP Settings.

## 2. Claude API key

Create a key at console.anthropic.com (Settings → API Keys) and add a few dollars of credit. Reading one recipe costs roughly 1 to 5 cents, more for multi-page PDFs.

## 3. Cloudflare Worker (about 5 minutes)

```bash
cd kitchen-api
npm install
npx wrangler login                       # opens the browser
# Edit wrangler.toml: put your Supabase URL and anon key in [vars]
npx wrangler secret put ANTHROPIC_API_KEY   # paste the key when asked
npx wrangler deploy
```

Deploy prints the Worker's address, like `https://kitchen-api.<you>.workers.dev`. Opening `/health` there should show `{"ok":true}`.

Only signed-in users of your Supabase project can use the reader, so nobody else can spend your API credit.

## 4. Point the app at them

Fill in `kitchen/config.js`:

```js
export const SUPABASE_URL = "https://abcdxyz.supabase.co";
export const SUPABASE_ANON_KEY = "eyJ...";
export const API_URL = "https://kitchen-api.you.workers.dev";
```

Commit and push. These values are meant to be public: the anon key only allows what the database's row-level security rules allow.

## 5. Use it

- Open aidanstengel.com/kitchen on your phone, sign in with your email, and start a kitchen.
- Settings → **Share invite** sends your partner the link and invite code.
- iPhone: Safari → Share → Add to Home Screen. Android: menu → Install app. On Android you can also share a recipe link straight to Kitchen from any app.

## How it works

- **Links**: the Worker fetches the page and looks for the schema.org recipe data most recipe sites embed, so it skips the life story and ads. If a site blocks it, or it's a video or social post, the app asks for a screenshot or pasted text instead.
- **Photos and screenshots** are shrunk on the phone to 1600px before upload. Up to 8 pages per recipe.
- **The list** groups items by aisle. Adding a recipe whose ingredients are already on the list merges them ("2 clove" + "3 clove" → "5 clove") and notes which recipes they're for. Pantry staples (salt, oil, flour…) start unticked.
- **Recipe pages** scale ½× to 3×, and Cook mode keeps the screen on and lets you tick off steps.
- The model is `claude-opus-5-5` at low effort with structured output, so the reply always matches the recipe format. Server-side fallback is on: if Claude declines a request, the API retries it on a fallback model instead of failing. To change the model, edit `MODEL` in `src/index.ts`.
