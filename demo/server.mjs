import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
process.umask(0o077);
const pd = existsSync("node_modules/refine-plandalf/package.json")
  ? await import("refine-plandalf/public")
  : null;
const file = "../admin.private";
if (!existsSync(file)) writeFileSync(file, randomBytes(12).toString("hex"));
const auth = Buffer.from(
  "Basic " +
    Buffer.from("admin:" + readFileSync(file, "utf8")).toString("base64"),
);
const db = new DatabaseSync("../school.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS pages (id INTEGER PRIMARY KEY, slug TEXT UNIQUE, title TEXT,buy JSON,inline JSON,timer JSON); CREATE TABLE IF NOT EXISTS shop (id INTEGER PRIMARY KEY, data JSON)",
);
for (const slug of ["buy", "inline", "timer", "plain", "comment"])
  db.prepare("INSERT OR IGNORE INTO pages(slug,title) VALUES(?,?)").run(
    slug,
    "Aperture School",
  );
const fields = ["buy", "inline", "timer"];
const unpack = (row) => ({
  ...row,
  ...Object.fromEntries(fields.map((k) => [k, JSON.parse(row[k])])),
});
const shop = () =>
  JSON.parse(
    db.prepare("SELECT data FROM shop WHERE id=1").get()?.data ?? "null",
  );
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  function send(status, body, type = "application/json") {
    res.writeHead(status, { "Content-Type": type + "; charset=utf-8" });
    res.end(type === "application/json" ? JSON.stringify(body) : body);
  }
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    const row = db
      .prepare("SELECT * FROM pages WHERE slug=?")
      .get(path.slice(1));
    if (row && req.method === "GET") {
      const value = unpack(row),
        p = pd?.page(shop);
      const content = p
        ? fields.map((k) => p.element(k, value[k])).join("") +
          p.scripts() +
          p.scripts()
        : "";
      return send(
        200,
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Aperture School</title></head><body><h1>' +
          escape(row.title) +
          "</h1><p>Photography course · $249</p>" +
          (path === "/comment" ? escape('<plandalf-buy link="comment">') : "") +
          content +
          "</body></html>",
        "text/html",
      );
    }
    const token = Buffer.from(req.headers.authorization ?? "");
    if (token.length !== auth.length || !timingSafeEqual(token, auth)) {
      res.setHeader("WWW-Authenticate", 'Basic realm="Aperture School"');
      return send(401, { message: "Sign in" });
    }
    if (req.method === "GET") {
      if (path === "/api/access") return send(200, { owner: true });
      if (path === "/api/pages")
        return send(
          200,
          db.prepare("SELECT * FROM pages ORDER BY id").all().map(unpack),
        );
      if (pd && path === "/admin/")
        return send(200, readFileSync("dist/index.html"), "text/html");
      if (pd && /^\/admin\/assets\/[\w.-]+\.(js|css)$/.test(path))
        return send(
          200,
          readFileSync("dist" + path.slice(6)),
          path.endsWith(".js") ? "text/javascript" : "text/css",
        );
    }
    let data;
    if (req.method === "PUT") {
      if (
        req.headers.origin !== "http://127.0.0.1:19100" ||
        req.headers["content-type"] !== "application/json"
      )
        return send(403, { message: "Invalid origin" });
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 65536)
          return send(413, { message: "Page too large" });
      }
      data = JSON.parse(body);
      if (!data || !pd) return send(400, { message: "Invalid record" });
    } else if (req.method !== "GET")
      return send(405, { message: "Invalid method" });
    if (pd && path === "/api/plandalf/1") {
      if (data)
        db.prepare("INSERT OR REPLACE INTO shop VALUES(1,?)").run(
          JSON.stringify(pd.settings(data)),
        );
      return send(200, { id: "1", ...pd.settings(shop()) });
    }
    const id = path.match(/^\/api\/pages\/(\d+)$/)?.[1];
    if (id) {
      const find = db.prepare("SELECT * FROM pages WHERE id=?");
      if (find.get(id)) {
        if (data) {
          if (typeof data.title !== "string" || !data.title.trim())
            throw Error("Enter a title.");
          const values = fields.map((k) => {
            const { data: v, errors } = pd.validate(k, data[k] ?? {});
            if (Object.keys(errors).length)
              throw Error(Object.values(errors)[0]);
            return v ? JSON.stringify(v) : null;
          });
          db.prepare(
            "UPDATE pages SET title=?,buy=?,inline=?,timer=? WHERE id=?",
          ).run(data.title, ...values, id);
        }
        return send(200, unpack(find.get(id)));
      }
    }
    send(404, { message: "Missing" });
  } catch (e) {
    send(400, { message: e.message });
  }
}).listen(19100, "127.0.0.1");
