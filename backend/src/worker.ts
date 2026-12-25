import { setTimeout as sleep } from "node:timers/promises";
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createRuntime } from "./runtime";
import { processNextImagePreview } from "./image-previews";
import { cleanup } from "./index";
import { dispatchReminders } from "./wechat-reminders";
import {reconcilePayments} from "./virtual-payments";

export async function runWorker() {
  const runtime = await createRuntime({ ...process.env, PGPOOL_MAX: "2" });
  const stop = new AbortController();
  const shutdown = () => stop.abort();
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
  // Only one image in memory at a time. Image I/O must not delay reminders.
  const previews = async () => {
    while (!stop.signal.aborted) {
      try {
        if (await processNextImagePreview(runtime.env)) continue;
      } catch {
        console.error(JSON.stringify({event: "worker.preview.failed"}));
      }
      await sleep(10_000, undefined, {signal: stop.signal}).catch(() => {});
    }
  };
  const processing = previews();
  let nextCleanup = 0;
  let nextPayments = 0;
  try {
    while (!stop.signal.aborted) {
      try {
        await runtime.env.DB.withJobLock("folio:maintenance", async () => {
          if (Date.now() >= nextPayments) {
            await reconcilePayments(runtime.env);
            nextPayments = Date.now() + 5 * 60_000;
          }
          if (Date.now() >= nextCleanup) {
            await cleanup(runtime.env);
            nextCleanup = Date.now() + 60 * 60_000;
          }
          if (!stop.signal.aborted) await dispatchReminders(runtime.env);
        });
        await writeFile("/tmp/worker-heartbeat", String(Date.now()));
        console.log(
          JSON.stringify({
            event: "worker.cycle.completed",
            time: new Date().toISOString(),
          }),
        );
      } catch (error) {
        // Keep credentials and upstream request bodies out of the process log.
        console.error(
          JSON.stringify({
            event: "worker.cycle.failed",
            code: (error as { code?: string }).code || "INTERNAL_ERROR",
          }),
        );
      }
      await sleep(30_000, undefined, { signal: stop.signal }).catch(() => {});
    }
  } finally {
    process.removeListener("SIGTERM", shutdown);
    process.removeListener("SIGINT", shutdown);
    shutdown();
    await processing;
    await runtime.close();
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runWorker();
