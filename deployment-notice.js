(() => {
  const RELEASE_ID = "imv-chatgpt-deploy-20261219-1";
  const STORAGE_KEY = "imv_seen_deployment_notice";
  try {
    if (localStorage.getItem(STORAGE_KEY) === RELEASE_ID) return;
    localStorage.setItem(STORAGE_KEY, RELEASE_ID);
  } catch (_) {}
  const style = document.createElement("style");
  style.textContent = `
    #imv-deploy-screen{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#090b16;color:#fff;font-family:Arial,Helvetica,sans-serif;text-align:center}
    #imv-deploy-screen .imv-deploy-card{width:min(440px,100%)}
    #imv-deploy-screen .imv-deploy-logo{width:76px;height:76px;margin:0 auto 25px;border-radius:22px;display:grid;place-items:center;background:#242b49;color:#a99aff;font-size:48px;font-weight:800}
    #imv-deploy-screen h1{font-size:clamp(25px,6vw,34px);margin:0 0 12px}
    #imv-deploy-screen p{color:#b8bdd0;line-height:1.6;margin:0}
    #imv-deploy-screen .imv-spinner{width:38px;height:38px;margin:26px auto 18px;border:4px solid #343b58;border-top-color:#9b8aff;border-radius:50%;animation:imv-spin .8s linear infinite}
    #imv-deploy-screen .imv-progress{height:5px;margin:22px 0 0;border-radius:9px;background:#252b40;overflow:hidden}
    #imv-deploy-screen .imv-progress span{display:block;height:100%;width:0;background:#9b8aff;animation:imv-fill 60s linear forwards}
    #imv-deploy-screen .imv-small{font-size:12px;margin-top:14px;color:#818aa5}
    @keyframes imv-spin{to{transform:rotate(360deg)}}
    @keyframes imv-fill{to{width:100%}}
    @media(prefers-reduced-motion:reduce){#imv-deploy-screen .imv-spinner{animation:none}#imv-deploy-screen .imv-progress span{animation:none;width:100%}}
  `;
  document.head.appendChild(style);
  const overlay = document.createElement("div");
  overlay.id = "imv-deploy-screen";
  overlay.setAttribute("role","status");
  overlay.setAttribute("aria-live","polite");
  overlay.innerHTML = '<div class="imv-deploy-card"><div class="imv-deploy-logo">∞</div><h1>ChatGPT is updating InfinityMetaVerse</h1><p>A new website update has been deployed. Please wait while the updated experience finishes loading.</p><div class="imv-spinner" aria-hidden="true"></div><p>Update in progress · Please wait up to 1 minute</p><div class="imv-progress" aria-hidden="true"><span></span></div><p class="imv-small">InfinityMetaVerse · Powered by imagination</p></div>';
  document.body.appendChild(overlay);
  window.setTimeout(() => {
    overlay.style.opacity = "0";
    overlay.style.transition = "opacity .35s ease";
    window.setTimeout(() => overlay.remove(), 400);
  }, 60000);
})();