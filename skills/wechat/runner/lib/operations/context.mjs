/**
 * 运行期上下文：由 automation 构造后传入各操作。
 * @typedef {object} RunContext
 * @property {object} opts 合并后的 CLI + task-config
 * @property {ReturnType<import('../../logging/jsonl-logger.mjs').createLogger>} logger
 * @property {'primary' | 'fallback'} mode
 * @property {number} mult 延迟倍率（回退路径 >1）
 * @property {object} delays opts.config.delays
 */

/**
 * 构造 RunContext（供测试或外部直接调用单步操作时使用）。
 * @param {object} opts
 * @param {ReturnType<import('../../logging/jsonl-logger.mjs').createLogger>} logger
 * @param {'primary' | 'fallback'} mode
 * @returns {RunContext}
 */
export function createRunContext(opts, logger, mode) {
  const mult =
    mode === "fallback"
      ? opts.config.fallbackDelayMultiplier ?? 1.35
      : 1;
  return {
    opts,
    logger,
    mode,
    mult,
    delays: opts.config.delays,
  };
}
