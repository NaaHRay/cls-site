// GitHub sign-in for Decap CMS (/admin). One URL does both halves of OAuth: without ?code it sends the
// popup to GitHub; with ?code it swaps the code for a token and hands it to the /admin window.
// Needs GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in the Vercel project's environment variables.
export async function GET(request) {
  const url = new URL(request.url);
  const { GITHUB_CLIENT_ID: id, GITHUB_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) return new Response("GitHub sign-in is not set up yet.", { status: 500 });

  const code = url.searchParams.get("code");
  if (!code) {
    const state = crypto.randomUUID();
    const to = new URL("https://github.com/login/oauth/authorize");
    to.search = new URLSearchParams({
      client_id: id,
      redirect_uri: url.origin + url.pathname,
      scope: "public_repo",
      state,
    });
    return new Response(null, {
      status: 302,
      headers: {
        location: to.href,
        "set-cookie": `oauth_state=${state}; Path=/api/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  const state = url.searchParams.get("state");
  if (!state || !request.headers.get("cookie")?.split("; ").includes(`oauth_state=${state}`))
    return new Response("Sign-in expired. Close this window and try again.", { status: 400 });

  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: id, client_secret: secret, code }),
  });
  const { access_token: token } = await res.json();
  if (!token) return new Response("GitHub refused the sign-in. Close this window and try again.", { status: 401 });

  const message = "authorization:github:success:" + JSON.stringify({ token, provider: "github" });
  // The token is only ever posted to this site's own origin, so another site cannot open the popup and take it.
  const script = `
    const origin = ${JSON.stringify(url.origin)};
    addEventListener("message", (e) => {
      if (e.origin === origin) opener.postMessage(${JSON.stringify(message).replace(/</g, "\\u003c")}, origin);
    });
    opener.postMessage("authorizing:github", origin);`;
  return new Response(`<!doctype html><script>${script}</script>`, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
