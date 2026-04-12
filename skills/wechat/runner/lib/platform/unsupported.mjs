import { platform } from "node:process";

const msg = (what) =>
  `${what} 尚未在本平台（${platform}）实现。请在 macOS / Windows / Linux 上运行，或为该平台补充 lib/platform 适配。`;

export async function activateApplication() {
  throw new Error(msg("activateApplication"));
}

export async function setClipboardImageFromFile() {
  throw new Error(msg("setClipboardImageFromFile"));
}
