(() => {
  // Use the latest main-branch commit timestamp as one shared clock for every visitor.
  // Never start a per-browser 60-second timer: late visitors join the same progress.
  const COMMIT_URL = "https://api.github.com/repos/xxmilocatsxx-sys/InfinityMetaVerses/commits/main";

  async function showSharedDeploymentScreen() {
    let startedAt;
    try {
      const response = await fetch(COMMIT_URL + "?_=" + Date.now(), {
        cache: "no-store",
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!response.ok) return;
      const commit = await response.json();
      startedAt = Date.parse(commit?.commit?.committer?.date || commit?.commit?.author?.date);
      if (!Number.isFinite(startedAt)) return;
    } catch (_) {
      // If the shared timestamp cannot be checked, skip the screen rather than
      // showing different, unsynchronised progress to different players.
      return;
    }

    const DURATION = 60000;
    const elapsed = Math.max(0, Date.now() - startedAt);
    const remaining = DURATION - elapsed;
    if (remaining <= 0) return;

    const style = document.createElement("style");
    style.textContent = `
      #imv-deploy-screen{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#090b16;color:#fff;font-family:Arial,Helvetica,sans-serif;text-align:center;opacity:1;transition:opacity .35s ease}
      #imv-deploy-screen .imv-deploy-card{width:min(440px,100%)}
      #imv-deploy-screen .imv-deploy-logo{width:76px;height:76px;margin:0 auto 25px;border-radius:22px;display:grid;place-items:center;background:#242b49;color:#a99aff;font-size:48px;font-weight:800}
      #imv-deploy-screen h1{font-size:clamp(25px,6vw,34px);margin:0 0 12px}
      #imv-deploy-screen p{color:#b8bdd0;line-height:1.6;margin:0}
      #imv-deploy-screen .imv-spinner{width:38px;height:38px;margin:26px auto 18px;border:4px solid #343b58;border-top-color:#9b8aff;border-radius:50%;animation:imv-spin .8s linear infinite}
      #imv-deploy-screen .imv-progress{height:5px;margin:22px 0 0;border-radius:9px;background:#252b40;overflow:hidden}
      #imv-deploy-screen .imv-progress span{display:block;height:100%;background:#9b8aff;transition:width ${remaining}ms linear}
      #imv-deploy-screen .imv-small{font-size:12px;margin-top:14px;color:#818aa5}
      @keyframes imv-spin{to{transform:rotate(360deg)}}
      @media(prefers-reduced-motion:reduce){#imv-deploy-screen .imv-spinner{animation:none}}
    `;
    document.head.appendChild(style);

    const overlay = document.createElement("div");
    overlay.id = "imv-deploy-screen";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "polite");
    overlay.innerHTML = '<div class="imv-deploy-card"><div class="imv-deploy-logo">∞</div><h1>ChatGPT is updating InfinityMetaVerse</h1><p>A new website update has been deployed. Please wait while the updated experience finishes loading. The page will refresh automatically when the update is ready.</p><div class="imv-spinner" aria-hidden="true"></div><p>Update in progress · This page will refresh automatically</p><div class="imv-progress" aria-hidden="true"><span></span></div><p class="imv-small">InfinityMetaVerse · Powered by imagination</p></div>';
    document.body.appendChild(overlay);

    const bar = overlay.querySelector(".imv-progress span");
    const progress = Math.min(100, (elapsed / DURATION) * 100);
    bar.style.width = progress + "%";
    requestAnimationFrame(() => {
      bar.style.width = "100%";
    });

    // Keep the update screen visible until the shared deployment window ends,
    // then reload so the latest page assets and UI are fetched again.
    window.setTimeout(() => {
      window.location.reload();
    }, remaining);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", showSharedDeploymentScreen, { once: true });
  } else {
    showSharedDeploymentScreen();
  }
})();
