// Kitchen: a shared recipe book and grocery list.
// No build step. Data lives in Supabase (or this browser, in demo mode).
import { SUPABASE_URL, SUPABASE_ANON_KEY, API_URL } from "./config.js";

const CATEGORIES = [
  "Produce", "Meat & Seafood", "Dairy & Eggs", "Bakery", "Pantry",
  "Spices & Seasonings", "Canned & Jarred", "Frozen", "Beverages", "Other",
];
const DEMO = !SUPABASE_URL || !SUPABASE_ANON_KEY;
const READER = !!API_URL && !DEMO;

/* ---------- Icons (static markup, never user data) ---------- */
const I = {
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1 1 2-2M3.5 12l1 1 2-2M3.5 18l1 1 2-2"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5V5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2v0a2 2 0 0 0 2 2h13"/><path d="M9 8h6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
  text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M4 11h16M4 16h10"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-8-5.2-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.8 12 21 12 21z"/></svg>',
  heartO: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-8-5.2-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.8 12 21 12 21z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/><path d="M3 4h2l2.5 11h11L21 8H6.5"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c4 0 7-3 7-7 0-5-5-7-5-12-3 2-5 5-5 8-1-1-2-2-2-4-2 2-2 5-2 8 0 4 3 7 7 7z"/></svg>',
};

/* ---------- DOM helpers ---------- */
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v; // only ever static icon markup
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
    else if (k === "value") el.value = v;
    else if (k === "checked") el.checked = !!v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const icon = (name) => h("span", { html: I[name], "aria-hidden": "true", style: { display: "contents" } });
const safeUrl = (u) => (typeof u === "string" && /^https:\/\//i.test(u) ? u : null);
const cssUrl = (u) => `url("${u.replace(/["\\\n\r]/g, encodeURIComponent)}")`;
let toastTimer;
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- Quantities ---------- */
const UNICODE_FRAC = { "½": 0.5, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 0.25, "¾": 0.75, "⅕": 0.2, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
function parseNum(s) {
  if (!s) return null;
  s = String(s).trim().replace(/([0-9])([½⅓⅔¼¾⅕⅛⅜⅝⅞])/g, "$1 $2");
  let total = 0, any = false;
  for (const part of s.split(/\s+/)) {
    if (UNICODE_FRAC[part] != null) { total += UNICODE_FRAC[part]; any = true; }
    else if (/^\d+\/\d+$/.test(part)) { const [a, b] = part.split("/").map(Number); if (!b) return null; total += a / b; any = true; }
    else if (/^\d*\.?\d+$/.test(part)) { total += parseFloat(part); any = true; }
    else return null;
  }
  return any ? total : null;
}
function fmtNum(n) {
  const whole = Math.floor(n + 1e-9);
  const frac = n - whole;
  const fracs = [[0, ""], [0.125, "1/8"], [0.25, "1/4"], [1 / 3, "1/3"], [0.375, "3/8"], [0.5, "1/2"], [0.625, "5/8"], [2 / 3, "2/3"], [0.75, "3/4"], [0.875, "7/8"], [1, ""]];
  let best = fracs[0];
  for (const f of fracs) if (Math.abs(f[0] - frac) < Math.abs(best[0] - frac)) best = f;
  if (Math.abs(best[0] - frac) > 0.04) return String(Math.round(n * 100) / 100);
  const w = best[0] === 1 ? whole + 1 : whole;
  if (!best[1]) return String(w);
  return w ? `${w} ${best[1]}` : best[1];
}
function scaleQty(q, factor) {
  if (!q || factor === 1) return q || "";
  const range = String(q).split(/\s*[-–]\s*/);
  const nums = range.map(parseNum);
  if (nums.some((n) => n == null)) return q;
  return nums.map((n) => fmtNum(n * factor)).join("–");
}
// "2 clove" + "3 clove" -> "5 clove"; otherwise "2 cup + 1 can"
function combineQty(a, b) {
  if (!a) return b || "";
  if (!b) return a;
  const split = (s) => { const m = String(s).match(/^([\d\s./½⅓⅔¼¾⅕⅛⅜⅝⅞]+)\s*(.*)$/); return m ? [parseNum(m[1]), m[2].trim().toLowerCase().replace(/s$/, "")] : [null, s]; };
  const [na, ua] = split(a), [nb, ub] = split(b);
  if (na != null && nb != null && ua === ub) return `${fmtNum(na + nb)}${ua ? " " + ua : ""}`;
  return `${a} + ${b}`;
}
const ingQty = (ing) => [ing.quantity, ing.unit].filter(Boolean).join(" ");
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ").replace(/(es|s)$/, "");

/* ---------- Guess a category for typed items ---------- */
const GUESS = [
  ["Produce", "apple banana lemon lime orange onion garlic shallot potato tomato lettuce spinach kale carrot celery pepper jalapeno cucumber zucchini squash avocado cilantro parsley basil mint thyme rosemary ginger mushroom berries strawberr blueberr broccoli cauliflower cabbage scallion green onion leek corn grape pear peach mango herb salad arugula"],
  ["Meat & Seafood", "chicken beef pork steak bacon sausage turkey lamb ground shrimp salmon fish tuna cod ham prosciutto chorizo meat"],
  ["Dairy & Eggs", "milk butter cheese cheddar parmesan mozzarella yogurt cream egg sour cream ricotta feta"],
  ["Bakery", "bread bun roll tortilla pita bagel baguette croissant naan"],
  ["Spices & Seasonings", "salt cumin paprika oregano cinnamon chili powder nutmeg turmeric curry seasoning bay leaves vanilla"],
  ["Canned & Jarred", "canned beans broth stock tomato paste salsa jar peanut butter jam pickles olives coconut milk"],
  ["Frozen", "frozen ice"],
  ["Beverages", "coffee tea juice soda wine beer sparkling water"],
  ["Pantry", "flour sugar rice pasta noodle oil vinegar soy sauce honey oats cereal baking cracker chips nuts almond lentil quinoa breadcrumb cornstarch syrup"],
];
function guessCategory(name) {
  // Match whole words (or word starts, for stems like "strawberr"), so "rice" isn't "ice".
  const n = String(name).toLowerCase();
  for (const [cat, words] of GUESS) for (const w of words.split(" ")) if (w && new RegExp(`\\b${w}`).test(n)) return cat;
  return "Other";
}

/* ---------- Data stores ---------- */
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

class DemoStore {
  mode = "demo";
  listeners = new Set();
  constructor() {
    const saved = JSON.parse(localStorage.getItem("kitchen-demo") || "null");
    this.recipes = saved?.recipes || [];
    this.groceries = saved?.groceries || [];
    this.household = { id: "demo", name: "Our kitchen", invite_code: "DEMO" };
    this.members = [{ user_id: "me", display_name: "You" }];
    this.me = { id: "me", email: "" };
    this.myName = "You";
  }
  async init() { return { signedIn: true, household: true }; }
  onChange(fn) { this.listeners.add(fn); }
  save() { localStorage.setItem("kitchen-demo", JSON.stringify({ recipes: this.recipes, groceries: this.groceries })); this.listeners.forEach((f) => f()); }
  async addRecipe(r) { const row = { ...r, id: uid(), created_at: new Date().toISOString(), favorite: false }; this.recipes.unshift(row); this.save(); return row; }
  async updateRecipe(id, patch) { const r = this.recipes.find((x) => x.id === id); Object.assign(r, patch); this.save(); }
  async deleteRecipe(id) { this.recipes = this.recipes.filter((x) => x.id !== id); this.save(); }
  async insertGroceries(items) { for (const i of items) this.groceries.push({ checked: false, ...i, id: uid(), created_at: new Date().toISOString() }); this.save(); }
  async updateGrocery(id, patch) { const g = this.groceries.find((x) => x.id === id); if (g) Object.assign(g, patch); this.save(); }
  async removeGroceries(ids) { const s = new Set(ids); this.groceries = this.groceries.filter((g) => !s.has(g.id)); this.save(); }
}

class CloudStore {
  mode = "cloud";
  listeners = new Set();
  recipes = [];
  groceries = [];
  household = null;
  members = [];
  me = null;
  myName = "";
  async init() {
    const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
    this.sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } });
    const { data } = await this.sb.auth.getSession();
    this.sb.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || (event === "SIGNED_IN" && !this.me)) location.reload();
      this.session = session;
    });
    this.session = data.session;
    if (!this.session) return { signedIn: false };
    this.me = this.session.user;
    return { signedIn: true, household: await this.loadHousehold() };
  }
  onChange(fn) { this.listeners.add(fn); }
  emit() { this.listeners.forEach((f) => f()); }
  async loadHousehold() {
    const { data, error } = await this.sb.from("household_members").select("display_name, households(*)").eq("user_id", this.me.id);
    if (error) throw error;
    if (!data.length) return false;
    const pref = localStorage.getItem("kitchen-household");
    const row = data.find((d) => d.households.id === pref) || data[0];
    this.household = row.households;
    this.myName = row.display_name;
    this.allHouseholds = data.map((d) => d.households);
    await Promise.all([this.fetchRecipes(), this.fetchGroceries(), this.fetchMembers()]);
    this.subscribe();
    return true;
  }
  async fetchMembers() {
    const { data } = await this.sb.from("household_members").select("user_id, display_name").eq("household_id", this.household.id);
    this.members = data || [];
  }
  async fetchRecipes() {
    const { data, error } = await this.sb.from("recipes").select("*").eq("household_id", this.household.id).order("created_at", { ascending: false });
    if (error) throw error;
    this.recipes = data;
  }
  async fetchGroceries() {
    const { data, error } = await this.sb.from("grocery_items").select("*").eq("household_id", this.household.id).order("created_at");
    if (error) throw error;
    this.groceries = data;
  }
  subscribe() {
    const filter = `household_id=eq.${this.household.id}`;
    let gT, rT;
    this.channel = this.sb.channel("kitchen-" + this.household.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "grocery_items", filter }, () => {
        clearTimeout(gT); gT = setTimeout(() => this.fetchGroceries().then(() => this.emit()), 250);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "recipes", filter }, () => {
        clearTimeout(rT); rT = setTimeout(() => this.fetchRecipes().then(() => this.emit()), 250);
      })
      .subscribe();
    // Catch up after the phone wakes or the app comes back to the front.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") Promise.all([this.fetchGroceries(), this.fetchRecipes()]).then(() => this.emit());
    });
  }
  async sendCode(email) {
    const { error } = await this.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) throw error;
  }
  async verifyCode(email, token) {
    const { error } = await this.sb.auth.verifyOtp({ email, token, type: "email" });
    if (error) throw error;
  }
  async signOut() { await this.sb.auth.signOut(); }
  async createHousehold(name, myName) {
    const { data, error } = await this.sb.rpc("create_household", { household_name: name, member_name: myName });
    if (error) throw error;
    localStorage.setItem("kitchen-household", data.id);
  }
  async joinHousehold(code, myName) {
    const { data, error } = await this.sb.rpc("join_household", { code, member_name: myName });
    if (error) throw error;
    localStorage.setItem("kitchen-household", data.id);
  }
  async newInviteCode() {
    const { data, error } = await this.sb.rpc("new_invite_code", { h: this.household.id });
    if (error) throw error;
    this.household.invite_code = data;
  }
  async renameMe(name) {
    await this.sb.from("household_members").update({ display_name: name }).eq("household_id", this.household.id).eq("user_id", this.me.id);
    this.myName = name;
    await this.fetchMembers();
  }
  async addRecipe(r) {
    const { data, error } = await this.sb.from("recipes").insert({ ...r, household_id: this.household.id, created_by: this.me.id }).select().single();
    if (error) throw error;
    this.recipes.unshift(data); this.emit();
    return data;
  }
  async updateRecipe(id, patch) {
    const r = this.recipes.find((x) => x.id === id); if (r) Object.assign(r, patch); this.emit();
    const { error } = await this.sb.from("recipes").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) throw error;
  }
  async deleteRecipe(id) {
    this.recipes = this.recipes.filter((x) => x.id !== id); this.emit();
    const { error } = await this.sb.from("recipes").delete().eq("id", id);
    if (error) throw error;
  }
  async insertGroceries(items) {
    const rows = items.map((i) => ({ ...i, household_id: this.household.id, added_by: this.me.id }));
    const { data, error } = await this.sb.from("grocery_items").insert(rows).select();
    if (error) throw error;
    this.groceries.push(...data); this.emit();
  }
  async updateGrocery(id, patch) {
    const g = this.groceries.find((x) => x.id === id); if (g) Object.assign(g, patch); this.emit();
    const { error } = await this.sb.from("grocery_items").update(patch).eq("id", id);
    if (error) throw error;
  }
  async removeGroceries(ids) {
    const s = new Set(ids);
    this.groceries = this.groceries.filter((g) => !s.has(g.id)); this.emit();
    const { error } = await this.sb.from("grocery_items").delete().in("id", ids);
    if (error) throw error;
  }
  async parse(payload) {
    const res = await fetch(API_URL.replace(/\/$/, "") + "/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + this.session.access_token },
      body: JSON.stringify(payload),
    });
    let body = {};
    try { body = await res.json(); } catch {}
    if (!res.ok) throw new Error(body.message || "The recipe reader didn't answer. Try again.");
    return body;
  }
}

const store = DEMO ? new DemoStore() : new CloudStore();

/* Add items to the list, merging with anything already on it that isn't checked off. */
async function addToList(items) {
  const fresh = [];
  for (const it of items) {
    const name = it.name.trim();
    if (!name) continue;
    const match = store.groceries.find((g) => !g.checked && norm(g.name) === norm(name))
      || fresh.find((g) => norm(g.name) === norm(name));
    if (match) {
      const patch = {
        quantity: combineQty(match.quantity, it.quantity),
        recipe_title: [match.recipe_title, it.recipe_title].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", "),
      };
      if (match.id) await store.updateGrocery(match.id, patch); else Object.assign(match, patch);
    } else {
      fresh.push({ name, quantity: it.quantity || "", category: it.category || guessCategory(name), recipe_id: it.recipe_id || null, recipe_title: it.recipe_title || "" });
    }
  }
  if (fresh.length) await store.insertGroceries(fresh);
  return items.length;
}

/* ---------- App state + routing ---------- */
const state = {
  review: null,          // recipe being reviewed before saving
  editingId: null,       // set when the review screen edits an existing recipe
  files: [],             // picked files waiting to be read
  addMode: null,         // "files" | "url" | "text"
  linkValue: "",
  textValue: "",
  working: false,
  search: "",
  tag: "",
  favOnly: false,
  scale: 1,
  cook: false,
  doneSteps: new Set(),
};
let wakeLock = null;

function route() {
  const [, view = "list", id] = (location.hash || "#/list").split("/");
  return { view, id };
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
window.addEventListener("hashchange", () => { state.cook = false; releaseWake(); render(); window.scrollTo(0, 0); });

/* Re-render without losing the field the person is typing in. */
function render() {
  const app = document.getElementById("app");
  const active = document.activeElement;
  const keep = active?.dataset?.keep;
  const sel = keep && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;
  app.replaceChildren(...[].concat(view()));
  if (keep) {
    const el = app.querySelector(`[data-keep="${keep}"]`);
    if (el) { el.focus(); if (sel) try { el.setSelectionRange(...sel); } catch {} }
  }
}

function view() {
  const { view, id } = route();
  const screens = { list: listScreen, add: addScreen, review: reviewScreen, recipes: bookScreen, recipe: () => recipeScreen(id), settings: settingsScreen };
  const screen = (screens[view] || listScreen)();
  return [screen, tabbar(view)];
}

function tabbar(current) {
  const open = store.groceries.filter((g) => !g.checked).length;
  const tab = (hash, label, ic, active, extra) =>
    h("button", { class: "tab" + (extra || ""), "aria-current": active ? "page" : null, onclick: () => go(hash) }, ic, label);
  return h("nav", { class: "tabbar", "aria-label": "Main" },
    h("div", { class: "in" },
      tab("#/list", "List", [icon("cart"), open ? h("span", { class: "badge" }, open) : null], current === "list"),
      tab("#/add", "Add recipe", h("span", { class: "plus" }, icon("plus")), current === "add" || current === "review", " add-tab"),
      tab("#/recipes", "Recipes", icon("book"), current === "recipes" || current === "recipe"),
    ));
}

/* ---------- Grocery list ---------- */
function listScreen() {
  const open = store.groceries.filter((g) => !g.checked);
  const done = store.groceries.filter((g) => g.checked);
  const input = h("input", { class: "input", placeholder: "Add an item…", "aria-label": "Add an item", "data-keep": "quickadd", enterkeyhint: "done", autocomplete: "off" });
  const add = async (e) => {
    e.preventDefault();
    const v = input.value.trim();
    if (!v) return;
    input.value = "";
    // "2 lb chicken thighs" -> name "chicken thighs", quantity "2 lb"
    const m = v.match(/^([\d\s./½⅓⅔¼¾]+(?:\s*(?:lb|lbs|oz|g|kg|cup|cups|can|cans|bunch|pkg|dozen|ct)\b)?)\s+(.+)$/i);
    const [quantity, name] = m ? [m[1].trim(), m[2]] : ["", v];
    try { await addToList([{ name, quantity }]); } catch (err) { toast(err.message); }
  };

  const groups = CATEGORIES.map((c) => [c, open.filter((g) => (CATEGORIES.includes(g.category) ? g.category : "Other") === c)]).filter(([, items]) => items.length);

  return h("main", { class: "screen" },
    h("div", { class: "top" },
      h("h1", {}, "Grocery list"),
      h("button", { class: "icon-btn", "aria-label": "Settings", onclick: () => go("#/settings"), html: I.gear })),
    DEMO ? demoBanner() : null,
    h("form", { class: "quick-add", onsubmit: add }, input, h("button", { class: "btn primary", "aria-label": "Add", html: I.plus })),
    !store.groceries.length
      ? h("div", { class: "empty" },
          h("div", { class: "big" }, "Nothing on the list"),
          h("p", {}, "Add items above, or add a recipe and pick what you need."),
          h("button", { class: "btn primary", onclick: () => go("#/add") }, icon("plus"), "Add a recipe"))
      : null,
    groups.map(([cat, items]) => h("section", { class: "g-group" }, h("h3", {}, cat), items.map(groceryRow))),
    open.length === 0 && done.length ? h("p", { class: "center muted" }, "All done. Nice shopping.") : null,
    done.length ? h("section", { class: "g-group" }, h("h3", {}, `In the cart (${done.length})`), done.map(groceryRow)) : null,
    store.groceries.length
      ? h("div", { class: "list-actions" },
          done.length ? h("button", { class: "btn small", onclick: () => store.removeGroceries(done.map((g) => g.id)).catch((e) => toast(e.message)) }, "Clear checked") : null,
          h("button", { class: "btn small ghost", onclick: () => { if (confirm("Remove everything from the list?")) store.removeGroceries(store.groceries.map((g) => g.id)).catch((e) => toast(e.message)); } }, "Clear all"))
      : null,
  );
}

function groceryRow(g) {
  const toggle = () => store.updateGrocery(g.id, { checked: !g.checked }).catch((e) => toast(e.message));
  return h("div", { class: "g-item" + (g.checked ? " done" : "") },
    h("button", { class: "g-check", role: "checkbox", "aria-checked": g.checked ? "true" : "false", "aria-label": g.name, onclick: toggle, html: I.check }),
    h("button", { class: "g-text", onclick: toggle, tabindex: "-1" },
      h("span", { class: "g-name" }, g.name),
      g.quantity ? h("span", { class: "g-qty" }, g.quantity) : null,
      g.recipe_title ? h("span", { class: "g-from" }, "for " + g.recipe_title) : null),
    h("button", { class: "icon-btn", "aria-label": "Edit " + g.name, onclick: () => editGrocery(g), html: I.pen }),
  );
}

function editGrocery(g) {
  const name = h("input", { class: "input", value: g.name });
  const qty = h("input", { class: "input", value: g.quantity, placeholder: "Amount (optional)" });
  const cat = h("select", { class: "input" }, CATEGORIES.map((c) => h("option", { value: c, selected: c === g.category ? true : null }, c)));
  sheet((close) => [
    h("h2", { style: { marginTop: 0 } }, "Edit item"),
    h("div", { class: "stack" },
      h("label", { class: "field" }, h("span", {}, "Item"), name),
      h("label", { class: "field" }, h("span", {}, "Amount"), qty),
      h("label", { class: "field" }, h("span", {}, "Aisle"), cat),
      g.recipe_title ? h("p", { class: "muted small" }, "For " + g.recipe_title) : null,
      h("button", { class: "btn primary block", onclick: () => { store.updateGrocery(g.id, { name: name.value.trim() || g.name, quantity: qty.value.trim(), category: cat.value }).catch((e) => toast(e.message)); close(); } }, "Save"),
      h("button", { class: "btn block", onclick: () => { store.removeGroceries([g.id]).catch((e) => toast(e.message)); close(); } }, icon("trash"), "Remove from list")),
  ]);
}

function demoBanner() {
  return h("p", { class: "banner" }, h("b", {}, "Demo mode. "), "Everything is saved in this browser only, and the recipe reader is off. Fill in ", h("code", {}, "kitchen/config.js"), " to share with your household.");
}

/* ---------- Add a recipe ---------- */
function addScreen() {
  if (state.working) {
    return h("main", { class: "screen" }, h("div", { class: "working" },
      h("div", { class: "pot" }),
      h("h2", {}, "Reading the recipe…"),
      h("p", { class: "muted" }, "This usually takes 10 to 30 seconds.")));
  }
  const top = h("div", { class: "top" },
    state.addMode ? h("button", { class: "icon-btn", "aria-label": "Back", onclick: () => { state.addMode = null; render(); }, html: I.back }) : null,
    h("h1", { class: "grow" }, "Add a recipe"));

  if (!state.addMode) {
    const fileIn = h("input", { type: "file", accept: "image/*,application/pdf", multiple: true, hidden: true, onchange: (e) => { pickFiles(e.target.files); e.target.value = ""; } });
    const source = (ic, title, sub, onclick, disabled) =>
      h("button", { class: "source", onclick, disabled: disabled ? true : null, style: disabled ? { opacity: 0.55 } : null },
        h("span", { class: "ico", html: I[ic] }), h("span", {}, h("b", {}, title), h("small", {}, sub)));
    return h("main", { class: "screen" }, top,
      !READER ? h("p", { class: "banner" }, DEMO ? "The recipe reader needs the server set up (see the README). For now you can type a recipe in, or try the sample." : "The recipe reader isn't connected: set API_URL in config.js. You can still type recipes in.") : null,
      h("div", { class: "source-grid" },
        source("camera", "Photos, screenshots or PDF", "Pick one or more pages of the same recipe", () => fileIn.click(), !READER),
        source("link", "Paste a link", "From a recipe website", () => { state.addMode = "url"; render(); }, !READER),
        source("text", "Paste text", "Copied from a note, email or message", () => { state.addMode = "text"; render(); }, !READER),
        source("pen", "Write it yourself", "Type in a family recipe", () => startReview(blankRecipe())),
        DEMO ? source("flame", "Try a sample", "See what a read recipe looks like", () => startReview(sampleRecipe())) : null),
      fileIn);
  }
  if (state.addMode === "files") {
    const fileIn = h("input", { type: "file", accept: "image/*,application/pdf", multiple: true, hidden: true, onchange: (e) => { pickFiles(e.target.files); e.target.value = ""; } });
    return h("main", { class: "screen" }, top,
      h("p", { class: "muted" }, "Add every page or screenshot of this one recipe, then read it."),
      h("div", { class: "thumbs" }, state.files.map((f, i) =>
        h("div", { class: "t", style: f.preview ? { backgroundImage: cssUrl(f.preview) } : null },
          f.preview ? null : "PDF",
          h("button", { "aria-label": "Remove", onclick: () => { state.files.splice(i, 1); if (!state.files.length) state.addMode = null; render(); } }, "×")))),
      h("div", { class: "stack" },
        h("button", { class: "btn block", onclick: () => fileIn.click() }, icon("plus"), "Add another page"),
        h("button", { class: "btn primary block", onclick: () => readRecipe({ kind: "files", files: state.files.map(({ media_type, data }) => ({ media_type, data })) }) }, "Read recipe")),
      fileIn);
  }
  if (state.addMode === "url") {
    const input = h("input", { class: "input", type: "url", inputmode: "url", placeholder: "https://…", value: state.linkValue, "data-keep": "link", oninput: (e) => (state.linkValue = e.target.value) });
    return h("main", { class: "screen" }, top,
      h("form", { class: "stack", onsubmit: (e) => { e.preventDefault(); const u = extractUrl(state.linkValue); if (!u) return toast("Paste a link that starts with http"); readRecipe({ kind: "url", url: u }); } },
        h("label", { class: "field" }, h("span", {}, "Recipe link"), input),
        h("button", { class: "btn primary block" }, "Read recipe"),
        h("p", { class: "muted small" }, "Works with most recipe websites. If a site blocks it, or it's a video, take a screenshot instead.")));
  }
  if (state.addMode === "text") {
    const ta = h("textarea", { class: "input", rows: 12, placeholder: "Paste the ingredients and steps…", "data-keep": "text", oninput: (e) => (state.textValue = e.target.value) });
    ta.value = state.textValue;
    return h("main", { class: "screen" }, top,
      h("div", { class: "stack" },
        h("label", { class: "field" }, h("span", {}, "Recipe text"), ta),
        h("button", { class: "btn primary block", onclick: () => state.textValue.trim() ? readRecipe({ kind: "text", text: state.textValue }) : toast("Paste the recipe first") }, "Read recipe")));
  }
}

function extractUrl(s) { const m = String(s || "").match(/https?:\/\/[^\s<>"']+/i); return m ? m[0] : null; }

async function pickFiles(list) {
  const files = [...list];
  for (const f of files) {
    try {
      if (f.type === "application/pdf") {
        if (f.size > 25 * 1024 * 1024) { toast("That PDF is over 25 MB"); continue; }
        state.files.push({ media_type: "application/pdf", data: await toBase64(f), preview: null });
      } else if (f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name)) {
        const { data, preview } = await shrinkImage(f);
        state.files.push({ media_type: "image/jpeg", data, preview });
      } else toast("Only photos, screenshots and PDFs");
    } catch {
      toast("Couldn't open " + f.name);
    }
  }
  if (state.files.length > 8) { state.files.length = 8; toast("Up to 8 pages per recipe"); }
  if (state.files.length) state.addMode = "files";
  render();
}
function toBase64(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
}
// Resize to at most 1600px on the long side: plenty for reading text, and much faster to upload.
async function shrinkImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const max = 1600, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL("image/jpeg", 0.85);
    const p = document.createElement("canvas"), ps = 200 / Math.max(c.width, c.height);
    p.width = c.width * ps; p.height = c.height * ps; p.getContext("2d").drawImage(c, 0, 0, p.width, p.height);
    return { data: dataUrl.split(",")[1], preview: p.toDataURL("image/jpeg", 0.7) };
  } finally { URL.revokeObjectURL(url); }
}

async function readRecipe(payload) {
  state.working = true; render();
  try {
    const { recipe, source_url, image_url } = await store.parse(payload);
    state.files = []; state.linkValue = ""; state.textValue = ""; state.addMode = null;
    startReview({ ...recipe, source_url: source_url || null, image_url: image_url || null });
  } catch (err) {
    toast(err.message || "Couldn't read that recipe");
  } finally {
    state.working = false;
    if (route().view === "add") render();
  }
}

function blankRecipe() {
  return { title: "", description: "", servings: "", prep_time: "", cook_time: "", total_time: "", ingredients: [], steps: [], tags: [], notes: "", source_name: "", source_url: null, image_url: null };
}

/* ---------- Review / edit before saving ---------- */
function startReview(recipe, editingId = null) {
  const r = structuredClone(recipe);
  r.ingredients = (r.ingredients || []).map((i) => ({ section: "", original: "", item: "", quantity: "", unit: "", preparation: "", category: "Other", pantry_staple: false, ...i, _touched: !!i.item, buy: editingId ? false : !i.pantry_staple }));
  r.stepsText = (r.steps || []).map((s) => (s.section ? `## ${s.section}\n` : "") + s.text).join("\n\n");
  r.tagsText = (r.tags || []).join(", ");
  state.review = r;
  state.editingId = editingId;
  go("#/review");
}

function reviewScreen() {
  const r = state.review;
  if (!r) { setTimeout(() => go("#/add")); return h("main", { class: "screen" }); }
  const bind = (key, attrs = {}) => h("input", { class: "input", value: r[key] || "", oninput: (e) => (r[key] = e.target.value), ...attrs });

  const ingBox = h("div", {});
  const drawIngs = () => ingBox.replaceChildren(...r.ingredients.map((ing, idx) => ingredientEditor(ing, idx, drawIngs)));
  drawIngs();

  const steps = h("textarea", { class: "input", rows: 10, placeholder: "One step per paragraph", oninput: (e) => (r.stepsText = e.target.value) });
  steps.value = r.stepsText;
  const notes = h("textarea", { class: "input", rows: 3, oninput: (e) => (r.notes = e.target.value) });
  notes.value = r.notes || "";

  const buyCount = () => r.ingredients.filter((i) => i.buy && (i.item || i.original).trim()).length;
  const saveBtn = h("button", { class: "btn primary block", onclick: () => saveReview(true, true) });
  const listOnly = h("button", { class: "btn block", onclick: () => saveReview(false, true) });
  const refresh = () => {
    const n = buyCount();
    saveBtn.textContent = state.editingId ? (n ? `Save and add ${n} to list` : "Save changes") : (n ? `Save recipe + add ${n} to list` : "Save recipe");
    listOnly.textContent = `Just add ${n} to list`;
    listOnly.hidden = !!state.editingId || !n;
  };
  ingBox.addEventListener("change", refresh);
  refresh();

  return h("main", { class: "screen" },
    h("div", { class: "top" },
      h("button", { class: "icon-btn", "aria-label": "Back", onclick: () => history.back(), html: I.back }),
      h("h1", { class: "grow" }, state.editingId ? "Edit recipe" : "Check it over")),
    h("div", { class: "stack" },
      h("label", { class: "field" }, h("span", {}, "Title"), bind("title", { placeholder: "Grandma's lasagna" })),
      h("div", { class: "row" },
        h("label", { class: "field grow" }, h("span", {}, "Serves"), bind("servings")),
        h("label", { class: "field grow" }, h("span", {}, "Prep"), bind("prep_time")),
        h("label", { class: "field grow" }, h("span", {}, "Cook"), bind("cook_time")))),
    h("h2", {}, "Ingredients"),
    h("p", { class: "muted small" }, state.editingId ? "Tick anything you want to add to the grocery list now." : "Ticked items go on the grocery list. Pantry staples start unticked."),
    ingBox,
    h("button", { class: "btn small", style: { marginTop: "10px" }, onclick: () => { r.ingredients.push({ section: "", original: "", item: "", quantity: "", unit: "", preparation: "", category: "Other", buy: true }); drawIngs(); refresh(); ingBox.querySelector(".ing-edit:last-child input.input")?.focus(); } }, icon("plus"), "Add ingredient"),
    h("h2", {}, "Steps"), steps,
    h("h2", {}, "More"),
    h("div", { class: "stack" },
      h("label", { class: "field" }, h("span", {}, "Tags (comma separated)"), h("input", { class: "input", value: r.tagsText, oninput: (e) => (r.tagsText = e.target.value) })),
      h("label", { class: "field" }, h("span", {}, "Notes"), notes),
      r.source_url ? h("p", { class: "muted small" }, "From ", r.source_url) : null),
    h("div", { class: "sticky-actions" }, saveBtn, listOnly));
}

function ingredientEditor(ing, idx, redraw) {
  const r = state.review;
  const itemIn = h("input", { class: "input grow", value: ing.item, placeholder: "list name", "aria-label": "Grocery list name", oninput: (e) => { ing.item = e.target.value; ing._touched = true; } });
  const cat = h("select", { class: "input", "aria-label": "Aisle", onchange: (e) => (ing.category = e.target.value) },
    CATEGORIES.map((c) => h("option", { value: c, selected: c === ing.category ? true : null }, c)));
  return h("div", { class: "ing-edit" },
    h("input", { type: "checkbox", checked: ing.buy, "aria-label": "Add to grocery list", onchange: (e) => (ing.buy = e.target.checked) }),
    h("div", {},
      ing.section && (idx === 0 || r.ingredients[idx - 1].section !== ing.section) ? h("div", { class: "small muted", style: { fontWeight: 600, margin: "2px 0 6px" } }, ing.section) : null,
      h("input", { class: "input", value: ing.original, placeholder: "2 cloves garlic, minced", "aria-label": "Ingredient",
        oninput: (e) => { ing.original = e.target.value; if (!ing._touched) { const p = splitLine(ing.original); Object.assign(ing, p); itemIn.value = p.item; } } }),
      h("div", { class: "buy" }, "Buy:", itemIn, cat)),
    h("button", { class: "icon-btn", "aria-label": "Remove ingredient", onclick: () => { r.ingredients.splice(idx, 1); redraw(); }, html: I.x }));
}

// Best-effort split of a typed line: "2 cloves garlic, minced" -> qty 2, unit clove, item garlic.
const UNITS = "cups?|c|tablespoons?|tbsps?|tbs|T|teaspoons?|tsps?|t|pounds?|lbs?|ounces?|oz|grams?|g|kg|ml|l|liters?|cloves?|cans?|packages?|pkgs?|bunch(?:es)?|pinch(?:es)?|dash(?:es)?|slices?|sticks?|heads?|large|medium|small";
function splitLine(line) {
  const m = String(line).trim().match(new RegExp(`^([\\d\\s./½⅓⅔¼¾⅛-]+)?\\s*(?:(${UNITS})\\.?\\s+)?(?:of\\s+)?(.*)$`, "i"));
  const rest = (m?.[3] || line).trim();
  const [item, ...prep] = rest.split(",");
  return { quantity: (m?.[1] || "").trim(), unit: (m?.[2] || "").trim(), item: item.replace(/\(.*?\)/g, "").trim(), preparation: prep.join(",").trim(), category: guessCategory(item) };
}

function parseSteps(text) {
  const out = []; let section = "";
  for (const block of String(text).split(/\n\s*\n|\n(?=\d+[.)]\s)/)) {
    let t = block.trim(); if (!t) continue;
    const head = t.match(/^##\s*(.+)$/m);
    if (head) { section = head[1].trim(); t = t.replace(/^##.*$/m, "").trim(); if (!t) continue; }
    out.push({ section, text: t.replace(/^\d+[.)]\s*/, "") });
  }
  return out;
}

async function saveReview(saveRecipe, addItems) {
  const r = state.review;
  if (saveRecipe && !r.title.trim()) { toast("Give it a title first"); return; }
  const ingredients = r.ingredients
    .filter((i) => (i.original || i.item).trim())
    .map(({ buy, _touched, ...i }) => ({ ...i, original: i.original || [ingQty(i), i.item].filter(Boolean).join(" ") }));
  const recipe = {
    title: r.title.trim() || "Untitled",
    description: r.description || "", servings: r.servings || "", prep_time: r.prep_time || "", cook_time: r.cook_time || "", total_time: r.total_time || "",
    ingredients, steps: parseSteps(r.stepsText),
    tags: r.tagsText.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    notes: r.notes || "", source_name: r.source_name || "", source_url: safeUrl(r.source_url), image_url: safeUrl(r.image_url),
  };
  try {
    let saved = null;
    if (saveRecipe) {
      if (state.editingId) { await store.updateRecipe(state.editingId, recipe); saved = { id: state.editingId, ...recipe }; }
      else saved = await store.addRecipe(recipe);
    }
    let n = 0;
    if (addItems) {
      const buy = r.ingredients.filter((i) => i.buy && (i.item || i.original).trim());
      n = await addToList(buy.map((i) => ({ name: i.item || i.original, quantity: ingQty(i), category: i.category, recipe_id: saved?.id || null, recipe_title: recipe.title })));
    }
    toast([saveRecipe ? "Saved to recipes" : null, n ? `${n} item${n === 1 ? "" : "s"} added to list` : null].filter(Boolean).join(" · ") || "Saved");
    state.review = null;
    const dest = saveRecipe ? `#/recipe/${saved.id}` : "#/list";
    history.replaceState(null, "", dest);
    render();
  } catch (err) {
    toast(err.message || "Couldn't save");
  }
}

/* ---------- Recipe book ---------- */
function bookScreen() {
  const tags = [...new Set(store.recipes.flatMap((r) => r.tags || []))].sort();
  const q = state.search.trim().toLowerCase();
  const shown = store.recipes.filter((r) =>
    (!state.favOnly || r.favorite) &&
    (!state.tag || (r.tags || []).includes(state.tag)) &&
    (!q || [r.title, r.description, (r.tags || []).join(" "), (r.ingredients || []).map((i) => i.item).join(" ")].join(" ").toLowerCase().includes(q)));
  const search = h("input", { class: "input", type: "search", placeholder: "Search recipes or ingredients", "aria-label": "Search", value: state.search, "data-keep": "search", oninput: (e) => { state.search = e.target.value; render(); } });
  const chip = (label, pressed, onclick) => h("button", { class: "chip", "aria-pressed": pressed ? "true" : "false", onclick }, label);

  return h("main", { class: "screen" },
    h("div", { class: "top" }, h("h1", {}, "Recipes"),
      h("button", { class: "icon-btn", "aria-label": "Settings", onclick: () => go("#/settings"), html: I.gear })),
    store.recipes.length ? [
      h("div", { class: "search" }, h("span", { html: I.search, "aria-hidden": "true", style: { display: "contents" } }), search),
      h("div", { class: "chips" },
        chip("Favorites", state.favOnly, () => { state.favOnly = !state.favOnly; render(); }),
        tags.map((t) => chip(t, state.tag === t, () => { state.tag = state.tag === t ? "" : t; render(); }))),
    ] : null,
    !store.recipes.length
      ? h("div", { class: "empty" }, h("div", { class: "big" }, "Your recipe book is empty"), h("p", {}, "Recipes you save show up here."), h("button", { class: "btn primary", onclick: () => go("#/add") }, icon("plus"), "Add a recipe"))
      : !shown.length ? h("p", { class: "empty" }, "No recipes match.") : null,
    h("div", { class: "r-grid" }, shown.map((r) => {
      const img = safeUrl(r.image_url);
      return h("button", { class: "r-card", onclick: () => go(`#/recipe/${r.id}`) },
        h("div", { class: "r-img", style: img ? { backgroundImage: cssUrl(img) } : null },
          img ? null : h("span", { class: "ini" }, (r.title || "?").trim().charAt(0).toUpperCase()),
          r.favorite ? h("span", { class: "fav", html: I.heart }) : null),
        h("div", { class: "r-body" }, h("b", {}, r.title), h("small", {}, [r.total_time || r.cook_time, r.servings ? `serves ${r.servings}` : ""].filter(Boolean).join(" · "))));
    })));
}

function recipeScreen(id) {
  const r = store.recipes.find((x) => x.id === id);
  if (!r) return h("main", { class: "screen" }, h("div", { class: "empty" }, h("div", { class: "big" }, "Recipe not found"), h("button", { class: "btn", onclick: () => go("#/recipes") }, "Back to recipes")));
  if (state.recipeId !== id) { state.recipeId = id; state.scale = 1; state.doneSteps = new Set(); }
  const img = safeUrl(r.image_url);
  const src = safeUrl(r.source_url);
  let lastSection = null;

  return h("main", { class: "screen" + (state.cook ? " cook" : "") },
    h("div", { class: "top" },
      h("button", { class: "icon-btn", "aria-label": "Back", onclick: () => go("#/recipes"), html: I.back }),
      h("div", { class: "row" },
        h("button", { class: "icon-btn", "aria-label": r.favorite ? "Unfavorite" : "Favorite", "aria-pressed": r.favorite ? "true" : "false", style: { color: "var(--tomato)" }, onclick: () => store.updateRecipe(r.id, { favorite: !r.favorite }).catch((e) => toast(e.message)), html: r.favorite ? I.heart : I.heartO }),
        h("button", { class: "icon-btn", "aria-label": "Edit", onclick: () => startReview(r, r.id), html: I.pen }),
        h("button", { class: "icon-btn", "aria-label": "Delete", onclick: () => { if (confirm(`Delete "${r.title}"?`)) { store.deleteRecipe(r.id).catch((e) => toast(e.message)); go("#/recipes"); } }, html: I.trash }))),
    img && !state.cook ? h("div", { class: "hero", style: { backgroundImage: cssUrl(img) } }) : null,
    h("h1", {}, r.title),
    r.description && !state.cook ? h("p", { class: "muted" }, r.description) : null,
    h("div", { class: "meta" },
      r.servings ? h("span", {}, "Serves ", h("b", {}, r.servings)) : null,
      r.prep_time ? h("span", {}, "Prep ", h("b", {}, r.prep_time)) : null,
      r.cook_time ? h("span", {}, "Cook ", h("b", {}, r.cook_time)) : null,
      r.total_time && !r.cook_time ? h("span", {}, "Total ", h("b", {}, r.total_time)) : null),
    r.tags?.length && !state.cook ? h("div", { class: "tags" }, r.tags.map((t) => h("span", { class: "tag" }, t))) : null,
    h("div", { class: "detail-actions" },
      h("button", { class: "btn primary", onclick: () => pickForList(r) }, icon("cart"), "Add to list"),
      h("button", { class: "btn", onclick: () => toggleCook() }, icon("flame"), state.cook ? "Done cooking" : "Cook mode")),
    h("div", { class: "row", style: { justifyContent: "space-between" } },
      h("h2", {}, "Ingredients"),
      h("div", { class: "scale", role: "group", "aria-label": "Scale recipe" },
        [0.5, 1, 2, 3].map((f) => h("button", { "aria-pressed": state.scale === f ? "true" : "false", onclick: () => { state.scale = f; render(); } }, f === 0.5 ? "½×" : f + "×")))),
    h("ul", { class: "ing-list" }, (r.ingredients || []).map((i) => {
      const head = i.section && i.section !== lastSection ? h("li", { style: { border: 0, paddingBottom: 0 } }, h("h3", { style: { margin: "8px 0 0" } }, i.section)) : null;
      lastSection = i.section;
      const amt = [scaleQty(i.quantity, state.scale), i.unit].filter(Boolean).join(" ");
      const rest = amt && i.item ? [i.item, i.preparation].filter(Boolean).join(", ") : i.original;
      return [head, h("li", {}, amt ? h("span", { class: "amt" }, amt) : null, h("span", {}, rest))];
    })),
    h("h2", {}, "Steps"),
    h("ol", { class: "steps" }, (r.steps || []).map((s, n) =>
      h("li", { class: state.doneSteps.has(n) ? "done" : "", onclick: () => { state.doneSteps.has(n) ? state.doneSteps.delete(n) : state.doneSteps.add(n); render(); } },
        h("div", {}, s.section && (n === 0 || r.steps[n - 1].section !== s.section) ? h("div", { class: "small muted", style: { fontWeight: 700 } }, s.section) : null, s.text)))),
    r.notes ? [h("h2", {}, "Notes"), h("p", { style: { whiteSpace: "pre-wrap" } }, r.notes)] : null,
    src || r.source_name ? h("p", { class: "muted small", style: { marginTop: "24px" } }, "Source: ", src ? h("a", { href: src, target: "_blank", rel: "noopener noreferrer" }, r.source_name || new URL(src).hostname) : r.source_name) : null);
}

function pickForList(r) {
  const items = (r.ingredients || []).map((i) => ({ i, on: !i.pantry_staple }));
  sheet((close) => {
    const btn = h("button", { class: "btn primary block" });
    const upd = () => { const n = items.filter((x) => x.on).length; btn.textContent = n ? `Add ${n} item${n === 1 ? "" : "s"}` : "Pick items"; btn.disabled = !n; };
    btn.onclick = async () => {
      const n = await addToList(items.filter((x) => x.on).map(({ i }) => ({ name: i.item || i.original, quantity: [scaleQty(i.quantity, state.scale), i.unit].filter(Boolean).join(" "), category: i.category, recipe_id: r.id, recipe_title: r.title }))).catch((e) => toast(e.message));
      close(); if (n) toast(`${n} added to the list`);
    };
    upd();
    return [
      h("h2", { style: { marginTop: 0 } }, "What do you need?"),
      h("p", { class: "muted small" }, state.scale !== 1 ? `Amounts for ${state.scale}× the recipe. ` : "", "Pantry staples start unticked."),
      items.map((x) => h("label", { class: "pick-item" },
        h("input", { type: "checkbox", checked: x.on, onchange: (e) => { x.on = e.target.checked; upd(); } }),
        h("span", { class: "grow" }, x.i.item || x.i.original, h("span", { class: "muted" }, " ", [scaleQty(x.i.quantity, state.scale), x.i.unit].filter(Boolean).join(" "))))),
      h("div", { class: "sticky-actions", style: { bottom: "0" } }, btn),
    ];
  });
}

async function toggleCook() {
  state.cook = !state.cook;
  if (state.cook) {
    try { wakeLock = await navigator.wakeLock?.request("screen"); } catch {}
    toast("Screen will stay on. Tap a step when it's done.");
  } else releaseWake();
  render();
}
function releaseWake() { wakeLock?.release?.().catch(() => {}); wakeLock = null; }
document.addEventListener("visibilitychange", async () => {
  if (state.cook && document.visibilityState === "visible" && !wakeLock) try { wakeLock = await navigator.wakeLock?.request("screen"); } catch {}
});

/* ---------- Sheet (bottom modal) ---------- */
function sheet(build) {
  const bg = h("div", { class: "sheet-bg", onclick: (e) => { if (e.target === bg) close(); } });
  const close = () => { bg.remove(); document.removeEventListener("keydown", esc); };
  const esc = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", esc);
  bg.append(h("div", { class: "sheet", role: "dialog", "aria-modal": "true" }, h("div", { class: "grab" }), build(close)));
  document.body.append(bg);
  bg.querySelector("input, button, select")?.focus();
}

/* ---------- Settings ---------- */
function settingsScreen() {
  const hh = store.household;
  const name = h("input", { class: "input", value: store.myName, "data-keep": "myname" });
  const kitchen = h("input", { class: "input", value: hh?.name || "" });
  return h("main", { class: "screen" },
    h("div", { class: "top" }, h("button", { class: "icon-btn", "aria-label": "Back", onclick: () => history.back(), html: I.back }), h("h1", { class: "grow" }, "Settings")),
    DEMO ? demoBanner() : [
      h("div", { class: "card stack" },
        h("h2", { style: { marginTop: 0 } }, "Invite your household"),
        h("p", { class: "muted small" }, "Send them this link. After they sign in, they enter the code and you share one list and one recipe book."),
        h("p", { class: "code-input", style: { fontWeight: 700, margin: "8px 0" } }, hh.invite_code),
        h("div", { class: "row wrap" },
          h("button", { class: "btn small primary", onclick: () => shareInvite() }, "Share invite"),
          h("button", { class: "btn small ghost", onclick: async () => { if (!confirm("Make a new code? The old one stops working.")) return; try { await store.newInviteCode(); render(); } catch (e) { toast(e.message); } } }, "New code"))),
      h("h2", {}, "People"),
      h("ul", { class: "ing-list" }, store.members.map((m) => h("li", {}, h("span", { class: "grow" }, m.display_name || "Someone", m.user_id === store.me.id ? h("span", { class: "muted" }, " (you, " + store.me.email + ")") : null)))),
      h("h2", {}, "Names"),
      h("div", { class: "stack" },
        h("label", { class: "field" }, h("span", {}, "Your name"), name),
        h("label", { class: "field" }, h("span", {}, "Kitchen name"), kitchen),
        h("button", { class: "btn small", onclick: async () => {
          try {
            if (name.value.trim() !== store.myName) await store.renameMe(name.value.trim());
            if (kitchen.value.trim() && kitchen.value.trim() !== hh.name) { await store.sb.from("households").update({ name: kitchen.value.trim() }).eq("id", hh.id); hh.name = kitchen.value.trim(); }
            toast("Saved");
          } catch (e) { toast(e.message); }
        } }, "Save names")),
      h("h2", {}, "Account"),
      h("button", { class: "btn small", onclick: () => store.signOut() }, "Sign out"),
    ],
    h("h2", {}, "Install on your phone"),
    h("p", { class: "muted small" }, "iPhone: open this page in Safari, tap Share, then Add to Home Screen. Android: open the browser menu and tap Install app."),
  );
}

async function shareInvite() {
  const url = location.origin + location.pathname;
  const text = `Join our kitchen: open ${url}, sign in with your email, then enter the code ${store.household.invite_code}`;
  try {
    if (navigator.share) await navigator.share({ title: "Kitchen", text });
    else { await navigator.clipboard.writeText(text); toast("Invite copied"); }
  } catch {}
}

/* ---------- Sign in + household setup ---------- */
function signInScreen() {
  let email = "";
  const wrap = h("main", { class: "welcome" });
  const step1 = () => {
    const input = h("input", { class: "input", type: "email", autocomplete: "email", placeholder: "you@example.com", required: true });
    const btn = h("button", { class: "btn primary block" }, "Email me a sign-in code");
    wrap.replaceChildren(
      h("img", { class: "logo", src: "icon.svg", alt: "" }),
      h("h1", {}, "Kitchen"),
      h("p", { class: "muted" }, "Our recipe book and grocery list, shared."),
      h("form", { class: "stack", style: { marginTop: "18px" }, onsubmit: async (e) => {
        e.preventDefault(); email = input.value.trim(); btn.disabled = true; btn.textContent = "Sending…";
        try { await store.sendCode(email); step2(); } catch (err) { toast(err.message); btn.disabled = false; btn.textContent = "Email me a sign-in code"; }
      } }, h("label", { class: "field" }, h("span", {}, "Email"), input), btn));
    input.focus();
  };
  const step2 = () => {
    const input = h("input", { class: "input code-input", inputmode: "numeric", autocomplete: "one-time-code", maxlength: 10, placeholder: "123456" });
    wrap.replaceChildren(
      h("h1", {}, "Check your email"),
      h("p", { class: "muted" }, "We sent a code to ", h("b", {}, email), ". Enter it here, or tap the link in the email."),
      h("form", { class: "stack", style: { marginTop: "18px" }, onsubmit: async (e) => {
        e.preventDefault();
        try { await store.verifyCode(email, input.value.trim()); } catch (err) { toast(err.message); }
      } }, input, h("button", { class: "btn primary block" }, "Sign in"), h("button", { type: "button", class: "btn ghost block", onclick: step1 }, "Use a different email")));
    input.focus();
  };
  step1();
  return wrap;
}

function householdScreen() {
  const myName = h("input", { class: "input", placeholder: "Aidan", autocomplete: "given-name" });
  const kName = h("input", { class: "input", placeholder: "The Smith kitchen" });
  const code = h("input", { class: "input code-input", placeholder: "ABCD1234", maxlength: 8, autocapitalize: "characters" });
  const run = (fn) => async (e) => {
    e.preventDefault();
    if (!myName.value.trim()) { toast("Add your name first"); myName.focus(); return; }
    try { await fn(); location.reload(); } catch (err) { toast(err.message); }
  };
  return h("main", { class: "welcome" },
    h("h1", {}, "Welcome"),
    h("p", { class: "muted" }, "Signed in as ", store.me.email, "."),
    h("div", { class: "stack", style: { marginTop: "12px" } }, h("label", { class: "field" }, h("span", {}, "Your name"), myName)),
    h("div", { class: "card stack", style: { marginTop: "20px" } },
      h("b", {}, "Got an invite code?"),
      h("form", { class: "stack", onsubmit: run(() => store.joinHousehold(code.value, myName.value.trim())) }, code, h("button", { class: "btn primary block" }, "Join their kitchen"))),
    h("div", { class: "card stack", style: { marginTop: "14px" } },
      h("b", {}, "Or start a new one"),
      h("form", { class: "stack", onsubmit: run(() => store.createHousehold(kName.value.trim(), myName.value.trim())) }, kName, h("button", { class: "btn block" }, "Start our kitchen"))),
    h("button", { class: "btn ghost", style: { marginTop: "18px" }, onclick: () => store.signOut() }, "Sign out"));
}

/* ---------- Samples for demo mode ---------- */
function sampleRecipe() {
  const ing = (original, quantity, unit, item, preparation, category, pantry_staple = false) => ({ section: "", original, quantity, unit, item, preparation, category, pantry_staple });
  return {
    title: "Weeknight Lemon Garlic Chicken", description: "Crispy-skinned thighs in a bright pan sauce. One skillet, 35 minutes.",
    servings: "4", prep_time: "10 min", cook_time: "25 min", total_time: "35 min",
    ingredients: [
      ing("6 bone-in chicken thighs", "6", "", "chicken thighs", "bone-in", "Meat & Seafood"),
      ing("1 tsp kosher salt", "1", "tsp", "kosher salt", "", "Spices & Seasonings", true),
      ing("2 tbsp olive oil", "2", "tbsp", "olive oil", "", "Pantry", true),
      ing("6 cloves garlic, smashed", "6", "clove", "garlic", "smashed", "Produce"),
      ing("1 lemon, sliced", "1", "", "lemon", "sliced", "Produce"),
      ing("3/4 cup chicken broth", "3/4", "cup", "chicken broth", "", "Canned & Jarred"),
      ing("2 tbsp butter", "2", "tbsp", "butter", "", "Dairy & Eggs"),
      ing("1 bunch parsley, chopped", "1", "bunch", "parsley", "chopped", "Produce"),
    ],
    steps: [
      { section: "", text: "Pat the chicken dry and season all over with salt. Heat the oil in a large oven-safe skillet over medium-high heat." },
      { section: "", text: "Cook skin side down without moving until deep golden, 10 to 12 minutes. Flip and add the garlic and lemon slices." },
      { section: "", text: "Pour in the broth, then roast at 425°F until the chicken reaches 175°F, about 12 minutes." },
      { section: "", text: "Swirl the butter into the pan juices and scatter with parsley." },
    ],
    tags: ["chicken", "weeknight", "one pan"], notes: "Boneless thighs work too: cut the roasting time to 6 minutes.",
    source_name: "Sample", source_url: null, image_url: null,
  };
}

/* ---------- Start ---------- */
function handleShare() {
  // Android "Share to Kitchen" lands here with ?url= / ?text=
  const p = new URLSearchParams(location.search);
  const shared = p.get("url") || extractUrl(p.get("text")) || extractUrl(p.get("title"));
  if (p.has("url") || p.has("text") || p.has("title")) history.replaceState(null, "", location.pathname + (shared ? "#/add" : location.hash));
  if (shared && READER) { state.addMode = "url"; state.linkValue = shared; }
  else if (p.get("text") && READER) { state.addMode = "text"; state.textValue = p.get("text"); }
}

async function start() {
  const app = document.getElementById("app");
  try {
    const s = await store.init();
    if (!s.signedIn) { app.replaceChildren(signInScreen()); return; }
    if (!s.household) { app.replaceChildren(householdScreen()); return; }
  } catch (err) {
    console.error(err);
    app.replaceChildren(h("main", { class: "welcome" }, h("h1", {}, "Couldn't load"), h("p", { class: "muted" }, err.message || String(err)), h("button", { class: "btn primary", onclick: () => location.reload() }, "Try again")));
    return;
  }
  handleShare();
  store.onChange(() => { if (route().view !== "review") render(); });
  render();
}
start();

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
