// Shared Tradezella-style design tokens.
// These mirror the palette used by the Daily Journal so every page
// (Reports, Trades, Notebook, Challenges, Mentor, Backtest, Settings)
// looks like one product.

export const POS = "#22c493";
export const NEG = "#f2556e";

export const POS_T = "text-[#0e9f77] dark:text-[#2dd4a0]";
export const NEG_T = "text-[#d93a57] dark:text-[#ff6b86]";
export const MUTED = "text-[#5b6b82] dark:text-[#9db1cf]";
export const HEAD = "text-[#0a1f44] dark:text-white";
export const DIVIDER = "border-[#e2e7f0] dark:border-[#1c3a68]";

export const CARD =
  "gap-0 rounded-2xl bg-white dark:bg-[#0a1f44] border border-[#e2e7f0] dark:border-[#1c3a68] shadow-sm dark:shadow-none";
export const PANEL =
  "rounded-2xl border border-[#e2e7f0] dark:border-[#1c3a68] bg-[#fbfcfd] dark:bg-[#0a1f44]";
export const FIELD =
  "w-full h-10 rounded-lg border border-[#e2e7f0] dark:border-[#1c3a68] bg-white dark:bg-[#0a1f44] px-3 text-sm outline-none focus:ring-2 focus:ring-[#1776d6]";
export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1776d6]";

export const PAGE = "min-h-screen w-full p-3 sm:p-6 lg:p-8";
export const PAGE_BG =
  "bg-[#f6f7f9] text-[#0a1f44] dark:bg-[#050b1a] dark:text-[#f2f6ff]";

// Same accent palette + storage key as the Dashboard / Journal / Sidebar.
export const ACCENTS = {
  zella: { name: "Journalx", hex: "#1776d6", hex2: "#1e90ff" },
  indigo: { name: "Indigo", hex: "#2563eb", hex2: "#1e90ff" },
  emerald: { name: "Emerald", hex: "#10b981", hex2: "#06b6d4" },
  cyan: { name: "Ocean", hex: "#06b6d4", hex2: "#3b82f6" },
  amber: { name: "Amber", hex: "#f59e0b", hex2: "#ef4444" },
  rose: { name: "Rose", hex: "#f43f5e", hex2: "#ec4899" },
};

export const card = (extra = "") => `${CARD} ${extra}`;

// Emerald used to be the saved default accent, which now clashes with the
// navy/blue theme. Migrate that old default to blue once; a later explicit
// Emerald pick in AccentPicker (migration flag present) still sticks.
export const ACCENT_MIGRATION_KEY = "forgexAccentBlueDefaultV1";
export const resolveAccentKey = (saved, migrated) =>
  saved === "emerald" && !migrated ? "zella" : ACCENTS[saved] ? saved : "zella";
