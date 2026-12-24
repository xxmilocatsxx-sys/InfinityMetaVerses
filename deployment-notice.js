(() => {
  // Check GitHub frequently so already-open pages notice a new commit quickly,
  // show the update screen, and refresh themselves without player interaction.
  const COMMIT_URL = "https://api.github.com/repos/xxmilocatsxx-sys/InfinityMetaVerses/commits/main";
  const DURATION = 60000; // Keep the notice visible for one minute.
  const CHECK_INTERVAL = 15 * 1000;
  let knownCommit = null;
  let screenShown = false;

  async function readLatestCommit() {
    const response = await fetch(COMMIT_URL, {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!response.ok) throw new Error("Could not check the latest update.");
    const commit = await response.json();
    const startedAt = Date.parse(commit?.commit?.committer?.date || commit?.commit?.author?.date);
    if (!commit?.sha || !Number.isFinite(startedAt)) throw new Error("Invalid update information.");
    return { sha: commit.sha, startedAt };
  }

  function showUpdateScreen(remaining) {
    if (screenShown || remaining <= 0) return;
    screenShown = true;

    const style = document.createElement("style");
    style.textContent = `
      #imv-deploy-screen{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#090b16;color:#fff;font-family:Arial,Helvetica,sans-serif;text-align:center;opacity:1;transition:opacity .35s ease}
      #imv-deploy-screen .imv-deploy-card{width:min(440px,100%)}
      #imv-deploy-screen .imv-deploy-logo{width:92px;height:92px;margin:0 auto 25px;border-radius:25px;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,#102d55 0%,#091629 68%);border:1px solid #174d78;box-shadow:0 0 12px #20cfff66,0 0 30px #155bff55,inset 0 0 18px #123c7066;color:transparent;font-size:66px;font-weight:900;line-height:1;background-image:linear-gradient(115deg,#b8f7ff 0%,#45dcff 42%,#247aff 58%,#102fbb 100%);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 5px #54e5ff) drop-shadow(0 0 12px #176bff) drop-shadow(0 0 20px #123cff);animation:imv-neon-pulse 2.2s ease-in-out infinite alternate}
      #imv-deploy-screen h1{font-size:clamp(25px,6vw,34px);margin:0 0 12px}
      #imv-deploy-screen p{color:#b8bdd0;line-height:1.6;margin:0}
      #imv-deploy-screen .imv-spinner{width:38px;height:38px;margin:26px auto 18px;border:4px solid #343b58;border-top-color:#9b8aff;border-radius:50%;animation:imv-spin .8s linear infinite}
      #imv-deploy-screen .imv-progress{position:relative;height:7px;margin:22px 0 0;border-radius:9px;background:linear-gradient(90deg,#101c3b,#142c58,#101c3b);border:1px solid #1d477a;box-shadow:0 0 9px #075bba55,inset 0 0 5px #020817;overflow:hidden}
      #imv-deploy-screen .imv-progress span{position:absolute;top:0;left:0;width:42%;height:100%;border-radius:9px;background:linear-gradient(90deg,#123b9c 0%,#176bff 32%,#8cf4ff 50%,#176bff 72%,#102e91 100%);box-shadow:0 0 7px #168bff,0 0 15px #087bff,0 0 24px #075bff;animation:imv-install-sweep 1.7s ease-in-out infinite alternate}
      @keyframes imv-install-sweep{from{left:0}to{left:58%}}
      #imv-deploy-screen .imv-small{font-size:12px;margin-top:14px;color:#818aa5}
      @keyframes imv-spin{to{transform:rotate(360deg)}}\n      @keyframes imv-neon-pulse{from{filter:drop-shadow(0 0 4px #54e5ff) drop-shadow(0 0 9px #176bff) drop-shadow(0 0 15px #123cff)}to{filter:drop-shadow(0 0 8px #9af5ff) drop-shadow(0 0 16px #2685ff) drop-shadow(0 0 27px #174dff)}}
      @media(prefers-reduced-motion:reduce){#imv-deploy-screen .imv-spinner{animation:none}#imv-deploy-screen .imv-progress span{animation:none;left:0;width:100%;opacity:.75}}
    `;
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "imv-deploy-screen";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");
    overlay.innerHTML = '<div class="imv-deploy-card"><div class="imv-deploy-logo">∞</div><h1>InfinityMetaVerse is updating</h1><p>A new website update is ready. Please wait while the updated experience finishes loading. This page will refresh automatically when the update is ready.</p><div class="imv-spinner" aria-hidden="true"></div><p>Update in progress · Please wait</p><div class="imv-progress" aria-hidden="true"><span></span></div><p class="imv-small">InfinityMetaVerse · Powered by imagination</p></div>';
    document.body.appendChild(overlay);

    window.setTimeout(() => window.location.reload(), remaining);
  }

  async function checkForUpdate(initial = false) {
    try {
      const latest = await readLatestCommit();
      if (knownCommit === null) {
        knownCommit = latest.sha;
        const remaining = DURATION - Math.max(0, Date.now() - latest.startedAt);
        if (initial && remaining > 0) showUpdateScreen(remaining);
        return;
      }
      if (latest.sha !== knownCommit) {
        knownCommit = latest.sha;
        // For an already-open page, give the player a full notice window as
        // soon as the new commit is detected, then refresh automatically.
        showUpdateScreen(DURATION);
      }
    } catch (_) {
      // A temporary GitHub/network issue should never block the website.
    }
  }

  function start() {
    checkForUpdate(true);
    window.setInterval(() => checkForUpdate(false), CHECK_INTERVAL);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
