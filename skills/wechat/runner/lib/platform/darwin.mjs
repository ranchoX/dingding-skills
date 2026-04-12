import { execFile } from "child_process";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLIPBOARD_SWIFT = join(__dirname, "set-clipboard-image.swift");

/**
 * @param {string} appName
 */
export async function activateApplication(appName) {
  try {
    await execFileAsync("open", ["-a", appName], { timeout: 15000 });
  } catch (e) {
    const stderr = e?.stderr?.toString?.() || "";
    throw new Error(`activateApplication failed: ${stderr || e?.message || e}`);
  }
}

/**
 * @param {string} filePath
 */
export async function setClipboardImageFromFile(filePath) {
  try {
    await execFileAsync("swift", [CLIPBOARD_SWIFT, filePath], {
      timeout: 15000,
    });
  } catch (e) {
    const stderr = e?.stderr?.toString?.() || "";
    throw new Error(
      `setClipboardImageFromFile failed: ${stderr || e?.message || e}（需已安装 \`swift\`，见 xcode-select --install）`,
    );
  }
}
