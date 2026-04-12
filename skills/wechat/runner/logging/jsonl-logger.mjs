import { appendFileSync, mkdirSync } from "fs";
import { LOG_DIR, LOG_FILE } from "../lib/paths.mjs";

function nowIso() {
  return new Date().toISOString();
}

export function createLogger(runId) {
  mkdirSync(LOG_DIR, { recursive: true });

  const append = (obj) => {
    const line = JSON.stringify({ ...obj, runId, ts: nowIso() }) + "\n";
    appendFileSync(LOG_FILE, line, "utf8");
  };

  return {
    runId,
    append,
    async withStep(phase, step, fn) {
      const t0 = Date.now();
      append({ phase, step, event: "start" });
      try {
        const result = await fn();
        append({
          phase,
          step,
          event: "end",
          durationMs: Date.now() - t0,
          ok: true,
        });
        return { ok: true, result };
      } catch (e) {
        const err = String(e?.message || e);
        append({
          phase,
          step,
          event: "end",
          durationMs: Date.now() - t0,
          ok: false,
          error: err,
        });
        throw e;
      }
    },
  };
}
