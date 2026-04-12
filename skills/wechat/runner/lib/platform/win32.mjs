import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const PS_CLIP = [
  "-NoProfile",
  "-NonInteractive",
  "-Command",
  [
    "Add-Type -AssemblyName System.Windows.Forms",
    "Add-Type -AssemblyName System.Drawing",
    "$p = $env:WCR_CLIP_IMG",
    "if (-not $p) { throw 'missing WCR_CLIP_IMG' }",
    "$img = [System.Drawing.Image]::FromFile($p)",
    "[System.Windows.Forms.Clipboard]::SetImage($img)",
    "$img.Dispose()",
  ].join("; "),
];

/**
 * 通过窗口标题近似匹配将窗口置前（依赖客户端标题含关键字时更可靠）。
 * @param {string} appName
 */
export async function activateApplication(appName) {
  const safe = appName.replace(/'/g, "''");
  try {
    await execFileAsync(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        `$ws = New-Object -ComObject WScript.Shell; if (-not $ws.AppActivate('${safe}')) { exit 1 }`,
      ],
      { timeout: 15000, windowsHide: true },
    );
  } catch (e) {
    const stderr = e?.stderr?.toString?.() || "";
    throw new Error(
      `activateApplication failed: ${stderr || e?.message || e}（可改用 --skip-open 手动置前客户端）`,
    );
  }
}

/**
 * @param {string} filePath Windows 路径
 */
export async function setClipboardImageFromFile(filePath) {
  try {
    await execFileAsync("powershell.exe", PS_CLIP, {
      env: { ...process.env, WCR_CLIP_IMG: filePath },
      timeout: 15000,
      windowsHide: true,
    });
  } catch (e) {
    const stderr = e?.stderr?.toString?.() || "";
    throw new Error(
      `setClipboardImageFromFile failed: ${stderr || e?.message || e}`,
    );
  }
}
