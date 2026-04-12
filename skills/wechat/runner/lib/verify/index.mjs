import { existsSync } from "fs";
import { join } from "path";
import { screen, imageResource, saveImage } from "@nut-tree-fork/nut-js";
import { LOG_DIR, VERIFY_ASSETS } from "../paths.mjs";

/**
 * 截屏保存；若存在模板图则 screen.find 断言。
 * @returns {Promise<{ ok: boolean, skipped?: boolean, screenshot?: string, error?: string }>}
 */
export async function runVerify(opts, logger) {
  if (opts.no_verify) {
    logger.append({
      phase: "verify",
      step: "template_match",
      event: "skip",
      reason: "no_verify",
    });
    return { ok: true, skipped: true };
  }

  const templateName = opts.verify_template || "success.png";
  const templateFullPath = join(VERIFY_ASSETS, templateName);
  const screenshotPath = join(LOG_DIR, "last-verify-screenshot.png");

  const t0 = Date.now();
  logger.append({ phase: "verify", step: "template_match", event: "start" });

  try {
    const cap = await screen.capture();
    await saveImage(cap, screenshotPath);

    if (!existsSync(templateFullPath)) {
      if (opts.strict_verify) {
        throw new Error(
          `missing verify template: ${templateFullPath} (use --verify-template or add PNG under assets/verify/)`,
        );
      }
      logger.append({
        phase: "verify",
        step: "template_match",
        event: "end",
        durationMs: Date.now() - t0,
        ok: true,
        detail: "no_template_skipped_assertion",
        screenshot: screenshotPath,
      });
      return { ok: true, skipped: true, screenshot: screenshotPath };
    }

    screen.config.resourceDirectory = VERIFY_ASSETS;
    screen.config.confidence = opts.verify_confidence ?? 0.92;
    await screen.find(await imageResource(templateName));

    logger.append({
      phase: "verify",
      step: "template_match",
      event: "end",
      durationMs: Date.now() - t0,
      ok: true,
      screenshot: screenshotPath,
    });
    return { ok: true, screenshot: screenshotPath };
  } catch (e) {
    const err = String(e?.message || e);
    logger.append({
      phase: "verify",
      step: "template_match",
      event: "end",
      durationMs: Date.now() - t0,
      ok: false,
      error: err,
      screenshot: screenshotPath,
    });
    return { ok: false, error: err, screenshot: screenshotPath };
  }
}
