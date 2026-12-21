// Cloudflare Workers entry point.

import { handle, maintenance } from "./app.js";
import { loadConfig } from "./config.js";

export default {
  async fetch(request, env, ctx) {
    const cf = request.cf || {};
    const client = {
      ip: request.headers.get("cf-connecting-ip") || "",
      country: cf.country || request.headers.get("cf-ipcountry") || null,
      asn: cf.asn || null,
      asOrg: cf.asOrganization || null,
      proto: cf.httpProtocol || null,
      tls: cf.tlsVersion || null,
    };
    return handle(request, env, ctx, client, env.ASSETS);
  },

  async scheduled(_event, env, ctx) {
    if (env.DB) ctx.waitUntil(maintenance(env.DB, loadConfig(env), Date.now()));
  },
};
