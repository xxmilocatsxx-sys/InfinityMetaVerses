export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return Response.json({
        name: "InfinityMetaVerse API",
        status: "online",
        databaseBinding: Boolean(env.DB)
      });
    }

    return Response.json({ error: "Not found" }, { status: 404 });
  }
};
