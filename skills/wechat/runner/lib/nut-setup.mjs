import { keyboard, screen } from "@nut-tree-fork/nut-js";
import { VERIFY_ASSETS } from "./paths.mjs";

export function configureNut() {
  screen.config.resourceDirectory = VERIFY_ASSETS;
  screen.config.autoHighlight = false;
  screen.config.confidence = 0.92;
  keyboard.config.autoDelayMs = 85;
}
