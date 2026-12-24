(() => {
  const STORAGE_KEY = "imv_seen_deployment_version_v2";
  const VERSION_URL = "/deployment-version.json";
  const CHECK_INTERVAL = 3000;
  const DURATION = 60000;
  let screenShown = false;
  let currentVersion = null;
  let checkTimer = null;
  let checking = false;

  function showUpdateScreen(version) {
    if (screenShown) return;
    screenShown = true;
    const style = document.createElement("style");
    style.textContent = `
      #imv-deploy-screen{visibility:visible!important;position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#090b16;color:#fff;font-family:Arial,Helvetica,sans-serif;text-align:center}
      #imv-deploy-screen .imv-deploy-card{width:min(440px,100%)}
      #imv-deploy-screen .imv-deploy-logo{width:140px;height:112px;margin:0 auto 25px;display:grid;place-items:center}
      #imv-deploy-screen .imv-deploy-logo img{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 7px #168bff) drop-shadow(0 0 16px #075bba);animation:imv-neon-pulse 2.2s ease-in-out infinite alternate}
      #imv-deploy-screen h1{font-size:clamp(25px,6vw,34px);margin:0 0 12px}
      #imv-deploy-screen p{color:#b8bdd0;line-height:1.6;margin:0}
      #imv-deploy-screen .imv-spinner{width:38px;height:38px;margin:26px auto 18px;border:4px solid #343b58;border-top-color:#168bff;border-radius:50%;animation:imv-spin .8s linear infinite}
      #imv-deploy-screen .imv-progress{position:relative;height:7px;margin:22px 0 0;border-radius:9px;background:linear-gradient(90deg,#101c3b,#142c58,#101c3b);border:1px solid #1d477a;box-shadow:0 0 9px #075bba55,inset 0 0 5px #020817;overflow:hidden}
      #imv-deploy-screen .imv-progress span{position:absolute;top:0;left:0;width:42%;height:100%;border-radius:9px;background:linear-gradient(90deg,#063b91 0%,#087cff 32%,#b8e3ff 50%,#087cff 72%,#063b91 100%);box-shadow:0 0 7px #168bff,0 0 15px #087cff,0 0 24px #075bba;animation:imv-install-sweep 1.7s ease-in-out infinite alternate}
      @keyframes imv-install-sweep{from{left:0}to{left:58%}}
      #imv-deploy-screen .imv-small{font-size:12px;margin-top:14px;color:#818aa5}
      @keyframes imv-spin{to{transform:rotate(360deg)}}
      @keyframes imv-neon-pulse{from{filter:drop-shadow(0 0 4px #168bff) drop-shadow(0 0 9px #075bba)}to{filter:drop-shadow(0 0 9px #b8e3ff) drop-shadow(0 0 19px #087cff)}}
      @media(prefers-reduced-motion:reduce){#imv-deploy-screen .imv-spinner{animation:none}#imv-deploy-screen .imv-progress span{animation:none;left:0;width:100%;opacity:.75}}
    `;
    document.head.appendChild(style);
    const overlay=document.createElement("div");
    overlay.id="imv-deploy-screen";
    overlay.setAttribute("role","status");
    overlay.setAttribute("aria-live","polite");
    overlay.innerHTML='<div class="imv-deploy-card"><div class="imv-deploy-logo"><img src="/assets/imv-logo.svg?v=20261224" alt="InfinityMetaVerse logo"></div><h1>InfinityMetaVerse is updating</h1><p>A new website update is ready. Please wait while the updated experience finishes loading. This page will refresh automatically when the update is ready.</p><div class="imv-spinner" aria-hidden="true"></div><p>Update in progress · Please wait</p><div class="imv-progress" aria-hidden="true"><span></span></div><p class="imv-small">InfinityMetaVerse · Powered by imagination</p></div>';
    document.body.appendChild(overlay);
    window.setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, version); } catch (_) {}
      window.location.reload();
    }, DURATION);
  }

  async function checkVersion() {
    if (checking || screenShown) return;
    checking = true;
    try {
      // Unique URL and no-cache headers stop caches hiding a newly published version.
      const nonce = Date.now().toString(36) + Math.random().toString(36).slice(2);
      const response = await fetch(VERSION_URL + "?imv_check=" + nonce, {
        method: "GET", cache: "no-store", credentials: "same-origin",
        headers: { "Cache-Control": "no-cache, no-store, max-age=0", "Pragma": "no-cache" }
      });
      if (!response.ok) return;
      const data = await response.json();
      if (!data || typeof data.version !== "string" || !data.version) return;
      currentVersion = data.version;
      let seen = null;
      try { seen = localStorage.getItem(STORAGE_KEY); } catch (_) {}
      if (seen !== currentVersion) showUpdateScreen(currentVersion);
    } catch (_) {
      // Keep checking after temporary network failures.
    } finally {
      checking = false;
    }
  }

  function scheduleCheck() {
    window.clearTimeout(checkTimer);
    checkTimer = window.setTimeout(async () => {
      await checkVersion();
      scheduleCheck();
    }, CHECK_INTERVAL);
  }

  function start() {
    checkVersion();
    scheduleCheck();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion(); });
    window.addEventListener("focus", checkVersion);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();