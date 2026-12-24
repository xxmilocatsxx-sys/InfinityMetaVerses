(() => {
  // Check GitHub frequently so already-open pages notice a new commit quickly,
  // show the update screen, and refresh themselves without player interaction.
  const COMMIT_URL = "https://api.github.com/repos/xxmilocatsxx-sys/InfinityMetaVerses/commits/main";
  const DURATION = 60000;
  const RECENT_UPDATE_WINDOW = 60 * 60 * 1000;
  const CHECK_INTERVAL = 3 * 1000;
  let knownCommit = null;
  let screenShown = false;
  let latestCommit = null;
  let commitETag = null;

  async function readLatestCommit() {
    const headers = { Accept: "application/vnd.github+json" };
    if (commitETag) headers["If-None-Match"] = commitETag;
    const response = await fetch(COMMIT_URL, { cache: "no-store", headers });
    if (response.status === 304 && latestCommit) return latestCommit;
    if (!response.ok) throw new Error("Could not check the latest update.");
    const commit = await response.json();
    const startedAt = Date.parse(commit?.commit?.committer?.date || commit?.commit?.author?.date);
    if (!commit?.sha || !Number.isFinite(startedAt)) throw new Error("Invalid update information.");
    commitETag = response.headers.get("ETag") || commitETag;
    latestCommit = { sha: commit.sha, startedAt };
    return latestCommit;
  }

  function showUpdateScreen(remaining) {
    if (screenShown || remaining <= 0) return;
    screenShown = true;
    const style = document.createElement("style");
    style.textContent = `
      #imv-deploy-screen{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#090b16;color:#fff;font-family:Arial,Helvetica,sans-serif;text-align:center;opacity:1;transition:opacity .35s ease}
      #imv-deploy-screen .imv-deploy-card{width:min(440px,100%)}
      #imv-deploy-screen .imv-deploy-logo{width:140px;height:112px;margin:0 auto 25px;display:grid;place-items:center}
      #imv-deploy-screen .imv-deploy-logo img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 7px #a34cff) drop-shadow(0 0 16px #5425ff);animation:imv-neon-pulse 2.2s ease-in-out infinite alternate}
      #imv-deploy-screen h1{font-size:clamp(25px,6vw,34px);margin:0 0 12px}
      #imv-deploy-screen p{color:#b8bdd0;line-height:1.6;margin:0}
      #imv-deploy-screen .imv-spinner{width:38px;height:38px;margin:26px auto 18px;border:4px solid #343b58;border-top-color:#9b8aff;border-radius:50%;animation:imv-spin .8s linear infinite}
      #imv-deploy-screen .imv-progress{position:relative;height:7px;margin:22px 0 0;border-radius:9px;background:linear-gradient(90deg,#101c3b,#142c58,#101c3b);border:1px solid #1d477a;box-shadow:0 0 9px #075bba55,inset 0 0 5px #020817;overflow:hidden}
      #imv-deploy-screen .imv-progress span{position:absolute;top:0;left:0;width:42%;height:100%;border-radius:9px;background:linear-gradient(90deg,#5425b8 0%,#8b43ff 32%,#f0c4ff 50%,#8b43ff 72%,#4220a5 100%);box-shadow:0 0 7px #a34cff,0 0 15px #8b43ff,0 0 24px #5425ff;animation:imv-install-sweep 1.7s ease-in-out infinite alternate}
      @keyframes imv-install-sweep{from{left:0}to{left:58%}}
      #imv-deploy-screen .imv-small{font-size:12px;margin-top:14px;color:#818aa5}
      @keyframes imv-spin{to{transform:rotate(360deg)}}
      @keyframes imv-neon-pulse{from{filter:drop-shadow(0 0 4px #a34cff) drop-shadow(0 0 9px #5425ff)}to{filter:drop-shadow(0 0 9px #e0aaff) drop-shadow(0 0 19px #804bff)}}
      @media(prefers-reduced-motion:reduce){#imv-deploy-screen .imv-spinner{animation:none}#imv-deploy-screen .imv-progress span{animation:none;left:0;width:100%;opacity:.75}}
    `;
    document.head.appendChild(style);
    const overlay = document.createElement("div");
    overlay.id = "imv-deploy-screen";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");
    overlay.innerHTML = '<div class="imv-deploy-card"><div class="imv-deploy-logo"><img src="/assets/imv-logo.svg?v=20261224" alt="InfinityMetaVerse logo"></div><h1>InfinityMetaVerse is updating</h1><p>A new website update is ready. Please wait while the updated experience finishes loading. This page will refresh automatically when the update is ready.</p><div class="imv-spinner" aria-hidden="true"></div><p>Update in progress · Please wait</p><div class="imv-progress" aria-hidden="true"><span></span></div><p class="imv-small">InfinityMetaVerse · Powered by imagination</p></div>';
    document.body.appendChild(overlay);
    window.setTimeout(() => window.location.reload(), remaining);
  }

  async function checkForUpdate(initial = false) {
    try {
      const latest = await readLatestCommit();
      if (knownCommit === null) {
        knownCommit = latest.sha;
        const remaining = DURATION - Math.max(0, Date.now() - latest.startedAt);
        if (initial && latest.startedAt <= Date.now() && Date.now() - latest.startedAt < RECENT_UPDATE_WINDOW) showUpdateScreen(DURATION);
        return;
      }
      if (latest.sha !== knownCommit) {
        knownCommit = latest.sha;
        showUpdateScreen(DURATION);
      }
    } catch (_) {}
  }

  function start() {
    checkForUpdate(true);
    window.setInterval(() => checkForUpdate(false), CHECK_INTERVAL);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();