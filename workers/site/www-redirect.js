export default {
  fetch(request) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.hostname = "glorystarwears.com";
    url.port = "";
    return new Response(null, {
      status: 308,
      headers: {
        Location: url.href,
        "Strict-Transport-Security": "max-age=31536000",
        "X-Content-Type-Options": "nosniff",
      },
    });
  },
};
