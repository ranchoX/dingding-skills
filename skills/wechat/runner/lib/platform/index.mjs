/**
 * 平台相关能力（激活应用、图片剪贴板），与 nut 键鼠层解耦。
 * - darwin: open -a、Swift 写剪贴板
 * - win32: PowerShell WScript Shell / Forms 剪贴板
 * - linux: xdotool、xclip / wl-copy
 */
import { platform } from "node:process";
import * as darwin from "./darwin.mjs";
import * as win32 from "./win32.mjs";
import * as linux from "./linux.mjs";
import * as unsupported from "./unsupported.mjs";

const impl =
  platform === "darwin"
    ? darwin
    : platform === "win32"
      ? win32
      : platform === "linux"
        ? linux
        : unsupported;

/** @returns {NodeJS.Platform} */
export function getPlatform() {
  return platform;
}

export const activateApplication = impl.activateApplication;
export const setClipboardImageFromFile = impl.setClipboardImageFromFile;
