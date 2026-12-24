import {
  settings,
  validate,
  type Values,
  type Kind,
  type Shop,
} from "./options.js";
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export function page(read: () => Shop | null | undefined) {
  let used = false,
    sent = false;
  function config() {
    try {
      return settings(read());
    } catch (e) {
      console.warn(String(e));
      return null;
    }
  }
  function element(kind: Kind, value?: Values | null) {
    const shop = config();
    if (
      !shop ||
      !value ||
      !["buy", "timer", "inline"].includes(kind) ||
      typeof value !== "object" ||
      Object.values(value).some((v) => v != null && typeof v !== "string")
    )
      return "";
    const { data: d, errors } = validate(kind, value);
    if (!d || Object.keys(errors).length) return "";
    used = true;
    if (kind === "timer")
      return `<div data-plandalf-promo="${d.timer}" data-plandalf-frame="${d.frame}"></div>`;
    const mode = d.mode || shop.mode;
    if (kind === "inline")
      return `<div data-plandalf-mount="${d.link}" data-plandalf-mode="${mode}" style="margin:1em 0;isolation:isolate;width:100%"></div>`;
    const css = d.css.trim() || "plandalf-buy";
    const starter =
      css === "plandalf-buy"
        ? ";background:#12645e;color:#fff;font:inherit;font-weight:600;border:0;border-radius:4px;padding:.7em 1.2em"
        : "";
    const apply = d.timer ? ` data-plandalf-apply-promo="${d.timer}"` : "";
    return `<div style="margin:1em 0;text-align:${d.align}"><button type="button" class="${escape(css)}" style="float:none;width:auto${starter}" data-plandalf-present="${d.link}" data-plandalf-mode="${mode}" data-plandalf-frame="${d.frame}" data-plandalf-size="${d.size}"${apply}>${escape(d.label)}</button></div>`;
  }
  function scripts(nonce?: string) {
    const shop = config();
    if (!shop || sent || (!used && !shop.everywhere)) return "";
    sent = true;
    return `<script async${nonce ? ' nonce="' + escape(nonce) + '"' : ""} src="https://${shop.host}/js/plandalf-sdk.js"></script>`;
  }
  return { element, scripts };
}
export { settings, validate } from "./options.js";
export type { Values, Kind, Shop } from "./options.js";
