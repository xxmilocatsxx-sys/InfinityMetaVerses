export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Keep the canonical public profile URL in the browser while serving
    // the existing profile application document.
    if (
      request.method === "GET" &&
      /^\/user\/\d+\/profile\/?$/i.test(url.pathname)
    ) {
      url.pathname = "/players.html";
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }

    return env.ASSETS.fetch(request);
  }
};
