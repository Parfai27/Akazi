let started = false;
let running = false;

const SIX_HOURS = 6 * 60 * 60 * 1000;

/**
 * Read career pages again after the server is up, then email each subscriber the new roles that match them. This is
 * the only crawl that sends alerts; the build's crawl does not, so a deploy does not send one large batch.
 */
export function startJobRefresh() {
  if (started) return;
  started = true;

  const run = () => {
    if (running) return;
    running = true;
    void import("./run")
      // Only the server on Render emails people; a copy running on a computer for development must not.
      .then(({ crawlAll }) => crawlAll({ notify: process.env.RENDER === "true" }))
      .catch(() => undefined)
      .finally(() => {
        running = false;
      });
  };

  setTimeout(run, 15_000);
  setInterval(run, SIX_HOURS);
}
