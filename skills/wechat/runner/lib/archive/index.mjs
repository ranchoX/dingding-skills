import { cpSync, mkdirSync } from "fs";
import { join } from "path";
import { ARCHIVE_DIR, RUNNER_DIR } from "../paths.mjs";

const SNAPSHOT_PARTS = ["lib", "logging", "run.mjs", "package.json", "task-config.json"];

/**
 * 将 runner 内关键文件复制到 skills/wechat/scripts/archive/runner-snapshot-<iso>
 */
export function archiveRunnerSnapshot() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const destRoot = join(ARCHIVE_DIR, `runner-snapshot-${stamp}`);
  mkdirSync(destRoot, { recursive: true });

  for (const name of SNAPSHOT_PARTS) {
    const src = join(RUNNER_DIR, name);
    const dest = join(destRoot, name);
    cpSync(src, dest, { recursive: true });
  }
  return destRoot;
}
