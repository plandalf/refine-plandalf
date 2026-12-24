import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
const removed = process.argv.includes("removed");
for (const [path, attribute] of Object.entries({
  buy: "present",
  inline: "mount",
  timer: "promo",
  plain: null,
  comment: null,
})) {
  const r = await fetch("http://127.0.0.1:19100/" + path);
  assert.equal(r.status, 200);
  const html = await r.text(),
    dom = new JSDOM(html),
    doc = dom.window.document;
  assert.equal(dom.serialize(), new JSDOM(dom.serialize()).serialize());
  assert.equal(doc.querySelector("h1").textContent, "Aperture School");
  assert.equal(doc.querySelector("p").textContent, "Photography course · $249");
  if (attribute && !removed) {
    const tag = doc.querySelector("[data-plandalf-" + attribute + "]");
    assert.equal(
      tag.getAttribute("data-plandalf-" + attribute),
      path === "timer" ? "spring" : "photography-course-bundle-ZJqYbR5lP36",
    );
    if (path !== "timer") assert.equal(tag.dataset.plandalfMode, "test");
    assert.equal(doc.scripts.length, 1);
    assert.equal(
      doc.querySelector("script[async]").src,
      "https://webflow-review-studio.plandalf.dev/js/plandalf-sdk.js",
    );
    console.log(html.split("</p>")[1].split("<script")[0].trim());
  } else {
    assert.doesNotMatch(html, /data-plandalf-|plandalf-sdk/);
  }
  if (path === "comment")
    assert.ok(
      doc.body.textContent.includes("<plandalf-buy") &&
        !doc.querySelector("plandalf-buy"),
    );
  dom.window.close();
}
console.log(
  process.version,
  "five pages passed",
  removed ? "removed" : "installed",
);
