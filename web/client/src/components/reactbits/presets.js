// FiscalQuarry presets for React Bits components, so every placement shares one look.
import { COLORS } from "../../config/brand";

export const spotlightProps = {
  theme: "dark",
  spotlightColor: COLORS.gold,
  intensity: 0.12,
  spotlightSize: 260,
  softness: 0.8,
  borderGlow: 0.4,
  ambient: false,
  style: { "--spotlight-card-surface": COLORS.card, "--spotlight-card-border": COLORS.line },
};
