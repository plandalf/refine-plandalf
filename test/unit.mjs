import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { page } from "../lib/public.js";
import { settings } from "../lib/options.js";
for (const host of [
  "plandalf.dev",
  "x..plandalf.dev",
  "x.plandalf.dev.evil",
  "a-.plandalf.dev",
  '"><',
  "a.plandalf.dev/",
])
  assert.throws(() => settings({ host }));
let config = null;
const p = page(() => config);
assert.equal(p.element("timer", null), "");
assert.equal(p.scripts(), "");
config = { host: "shop.plandalf.dev", mode: "test" };
for (const key of ["link", "timer", "frame", "size", "align", "mode"])
  assert.equal(p.element("buy", { link: "x", [key]: "<" }), "");
const html = p.element("buy", {
  link: " &nbsp;https://site.test/go/course/?x=1\n",
  label: "<img>",
  timer: "spring",
  css: 'x" onclick="bad',
});
for (const fragment of [
  "&lt;img&gt;",
  'present="course"',
  'apply-promo="spring"',
  'mode="test"',
])
  assert.ok(html.includes(fragment));
assert.doesNotMatch(html, /onclick="|background:/);
assert.match(p.scripts('"'), /nonce="&quot;" src="https:\/\/shop.plandalf.dev/);
assert.equal(p.scripts(), "");
assert.doesNotMatch(
  p.element("timer", { timer: "spring", frame: "bar" }),
  /margin/,
);
assert.match(
  page(() => ({ everywhere: true })).scripts(),
  /admin.plandalf.dev/,
);
for (const file of process.argv.slice(2)) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw Error(file + " Invalid JSON");
  }
  if (!data || !p.element(data.kind, data))
    throw Error(file + " Invalid Checkout link, Timer slug or options.");
}
console.log(process.version, "public rendering passed");
const warnings = [];
const warn = console.warn;
console.warn = (m) => warnings.push(m);
const bad = page(() => ({ host: "evil.test" }));
assert.equal(bad.element("inline", { link: "x" }), "");
assert.equal(bad.scripts(), "");
assert.equal(page(() => null).element("inline", null), "");
assert.doesNotMatch(
  page(() => null).element("buy", { link: "sale", label: "" }),
  /button/,
);

console.warn = warn;
assert.match(warnings[0], /Invalid Plandalf host/);
