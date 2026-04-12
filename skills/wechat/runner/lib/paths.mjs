import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const RUNNER_DIR = join(__dirname, "..");
export const WECHAT_ROOT = join(RUNNER_DIR, "..");
export const LOG_DIR = join(WECHAT_ROOT, "logs");
export const LOG_FILE = join(LOG_DIR, "task.log");
export const VERIFY_ASSETS = join(WECHAT_ROOT, "assets", "verify");
export const ARCHIVE_DIR = join(WECHAT_ROOT, "scripts", "archive");
export const LAST_FAILURE_FILE = join(LOG_DIR, "last_failure.json");
export const CONFIG_PATH = join(RUNNER_DIR, "task-config.json");
