import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const url = "http://127.0.0.1:19100";
const authorization =
  "Basic " +
  Buffer.from("admin:" + readFileSync("../admin.private", "utf8")).toString(
    "base64",
  );
const anon = await fetch(url + "/admin/");
assert.equal(anon.status, 401);
assert.match(anon.headers.get("www-authenticate"), /Basic/);
const http = (path, opts = {}) =>
  fetch(new URL(path, url), {
    ...opts,
    headers: { authorization, origin: url, ...opts.headers },
  });
const get = async (path) => (await http("/api/" + path)).json();
const put = (path, data) =>
  http("/api/" + path, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
const host = "webflow-review-studio.plandalf.dev",
  slug = "photography-course-bundle-ZJqYbR5lP36";
assert.equal((await put("plandalf/1", { host: "bad.example" })).status, 400);
assert.equal(
  (
    await put("plandalf/1", {
      host: "admin.plandalf.dev",
      mode: "live",
      everywhere: true,
    })
  ).status,
  200,
);
assert.match(await (await fetch(url + "/plain")).text(), /admin.plandalf.dev/);
const pages = await get("pages");
const ids = {};
for (const { id, slug: path } of pages) {
  ids[path] = id;
  const record = {
    title: "Aperture School",
    buy: null,
    inline: null,
    timer: null,
  };
  if (path === "buy") record.buy = { link: slug, label: "Join" };
  if (path === "timer") record.timer = { timer: "spring" };
  if (path === "inline") record.inline = { link: slug };
  assert.equal((await put("pages/" + id, record)).status, 200);
}
assert.equal((await fetch(url + "/api/plandalf/1")).status, 401);
assert.equal(
  (
    await http("/api/plandalf/1", {
      method: "PUT",
      headers: {
        origin: "https://example.org",
        "Content-Type": "application/json",
      },
      body: "{}",
    })
  ).status,
  403,
);
const denied = process.argv.includes("denied");
let shopRead = false;
const html = await (await http("/admin/")).text();
const { window: w } = new JSDOM(html, {
  url: url + (denied ? "/admin/#/plandalf" : "/admin/"),
  pretendToBeVisual: true,
  runScripts: "outside-only",
});
const d = w.document;
Object.assign(w, {
  fetch: (path, opts) => {
    if (denied && path === "/api/access")
      return Promise.resolve(Response.json({ owner: false }));
    if (path === "/api/plandalf/1") shopRead = true;
    return http(path, opts);
  },
  AbortController,
  AbortSignal,
  TextDecoder,
  TextEncoder,
  Request,
  Response,
  Headers,
  structuredClone,
  ResizeObserver: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
  scrollTo() {},
  matchMedia: () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  }),
});
const js = await (await http(d.querySelector("script").src)).text();
w.eval(js.replace(/export default (\w+\(\));\s*$/, "$1;"));
const find = (q) => d.querySelector(q);
async function wait(fn) {
  for (let i = 0; i < 100; i++) {
    if (await fn()) return;
    await new Promise((resolve) => setTimeout(resolve, 30));
  }
  console.log(w.location.hash, d.body.textContent.slice(-700));
  throw Error(String(fn));
}
if (denied) {
  await wait(() => d.body.textContent.includes("Access denied"));
  assert.equal(shopRead, false);
  assert.equal(find('input[name="host"]'), null);
  for (const q of ["header", "title"])
    assert.equal(d.querySelectorAll(q).length, 1);
  console.log("Access denied before settings fetch");
  w.close();
  process.exit(0);
}
await wait(
  () => find('a[href="#/plandalf"]') && d.body.textContent.includes("Join"),
);
find('a[href="#/plandalf"]').click();
await wait(() => find('input[name="host"]'));
const { fireEvent } = await import("@testing-library/dom");
const byName = (name) => find('[name="' + name + '"]');
const change = (name, value) =>
  fireEvent.change(byName(name), { target: { value } });
const save = async () => {
  await wait(() => find("button[type=submit]:enabled"));
  find("button[type=submit]").click();
};
async function error(name, text) {
  await wait(
    () =>
      d.body.textContent.includes(text) &&
      byName(name).getAttribute("aria-invalid") === "true",
  );
  assert.equal(d.body.textContent.split(text).length, 2);
  assert.equal(d.querySelectorAll("[aria-invalid=true]").length, 1);
  assert.ok(byName(name).closest(".ant-form-item").textContent.includes(text));
  for (const q of ["header", "title"])
    assert.equal(d.querySelectorAll(q).length, 1);
}
assert.match(d.body.textContent, /Test domains/);
change("host", "invalid.test");
await save();
await error("host", "Invalid Plandalf host");
change("host", host);
fireEvent.mouseDown(find("[role=combobox]"));
await wait(() => find('.ant-select-item-option[title="Test"]'));
find('.ant-select-item-option[title="Test"]').click();
find("input[type=checkbox]").click();
await save();
await wait(async () => {
  const v = await get("plandalf/1");
  return v.host === host && v.mode === "test" && !v.everywhere;
});
const route = "pages/" + ids.plain;
async function open() {
  w.location.hash = "#/" + route;
  await wait(
    () => byName("buy.link") && byName("inline.link") && byName("timer.timer"),
  );
}
await open();
for (const combo of d.querySelectorAll("[role=combobox]")) {
  fireEvent.mouseDown(combo);
  await new Promise((r) => setTimeout(r, 80));
  fireEvent.keyDown(combo, { key: "Escape", keyCode: 27 });
}
for (const label of [
  "Centred box",
  "Panel from the side",
  "Sheet from the bottom",
  "Full screen",
  "Floating bar",
  "Strip at the top of the page",
  "In the page",
  "Standard",
  "Compact",
  "Wide",
  "Left",
  "Centre",
  "Right",
  "Site default",
  "Live",
  "Test",
])
  assert.ok(
    [...d.querySelectorAll(".ant-select-item-option")].some(
      (el) => el.textContent === label,
    ),
    label,
  );
change("title", "Blank");
await save();
await wait(async () => (await get(route)).title === "Blank");
const blank = await get(route);
assert.deepEqual([blank.buy, blank.inline, blank.timer], [null, null, null]);
await wait(() => !byName("buy.link"));
await open();
change("title", "Edited");
change("buy.link", "invalid link");
await save();
await error("buy.link", "Invalid Checkout link");
change("buy.link", "https://example.org/" + slug + "/");
change("buy.label", "");
await wait(() => !d.body.textContent.includes("Invalid Checkout link"));
await save();
await error("buy.label", "Missing Button text");
assert.equal(byName("title").value, "Edited");
change("buy.label", "Join");
await save();
await wait(async () => (await get(route)).buy?.link === slug);
await wait(() => !byName("buy.link"));
await open();
await wait(() => byName("buy.link").value === slug);
change("title", "Aperture School");
change("buy.link", "");
await save();
await wait(async () => {
  const v = await get(route);
  return v.buy === null && v.title === "Aperture School";
});
console.log(
  "Production admin menu, settings, validation, blank page, placement and removal passed",
);
w.close();
process.exit(0);
