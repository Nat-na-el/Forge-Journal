import { useEffect, useState } from "react";
import { ACCENTS, ACCENT_MIGRATION_KEY, CARD, POS_T, NEG_T, resolveAccentKey } from "../lib/uiTokens";

// Re-export the shared palette so existing imports keep working.
export { ACCENTS, CARD, POS_T, NEG_T };

export default function useAccent() {
  const [accent, setAccent] = useState(() => {
    try {
      const saved = localStorage.getItem("forgexAccent");
      return resolveAccentKey(saved, localStorage.getItem(ACCENT_MIGRATION_KEY));
    } catch {
      return "zella";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("forgexAccent", accent);
      localStorage.setItem(ACCENT_MIGRATION_KEY, "1");
    } catch {}
  }, [accent]);

  return { accent, setAccent, ac: ACCENTS[accent] || ACCENTS.zella };
}
