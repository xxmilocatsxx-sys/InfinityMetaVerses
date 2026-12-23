export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Serve the existing profile application for canonical public profile URLs.
    // The browser URL stays /user/<public_id>/profile, so players.js can read
    // the public ID directly from the pathname.
    if (request.method === "GET" && /^\\/user\\/\\d+\\/profile\\/?$/i.test(url.pathname)) {
      url.pathname = "/players.html";
      return env.ASSETS.fetch(new Request(url.toString(), request));
    }

    return env.ASSETS.fetch(request);
  }
};
