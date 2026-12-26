// Предпросмотр листа без Foundry: собирает шаблоны с тестовыми данными и снимает скриншот.
// Запуск: NODE_PATH=$(npm root -g) node tools/preview/render.mjs <out.png> [вкладка]
// THEME=artarius — тема, MODE=brief — краткий лист, CHROME=/путь/к/chrome — свой браузер для playwright-core.
import Handlebars from "handlebars";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const sys = p => path.join(root, "system", p);
const lang = JSON.parse(readFileSync(sys("lang/ru.json"), "utf8"));
const get = k => k.split(".").reduce((o, p) => o?.[p], lang) ?? k;
Handlebars.registerHelper("localize", (k, opts) => {
  let s = get(k);
  for ( const [a, b] of Object.entries(opts?.hash ?? {}) ) s = s.replace(`{${a}}`, b);
  return s;
});
Handlebars.registerHelper("vitruviumEq", (a, b) => a === b);
const tpl = p => Handlebars.compile(readFileSync(sys(p), "utf8"));
for ( const p of ["templates/actor/parts/item-list.hbs", "templates/actor/parts/statuses-levels.hbs"] ) {
  Handlebars.registerPartial(`systems/vitruvium/${p}`, readFileSync(sys(p), "utf8"));
}
const fix = html => html.replaceAll("systems/vitruvium/", `http://127.0.0.1:8123/system/`);

const chars = [["physique","Телосложение","teloslozhenie",2],["movement","Движение","dvizhenie",1],["attention","Внимание","vnimanie",3],["thinking","Мышление","myshlenie",1],["influence","Влияние","vliyanie",2],["will","Воля","volya",1]]
  .map(([key,label,icon,value]) => ({ key, label, hint: "", icon: `systems/vitruvium/assets/icons/${icon}.svg`, value, pips: [1,2,3].map(n => ({ n, on: n <= value })) }));
const tabs = ["description","domains","attributes","property","states","notes"].map(id => ({ id, group: "primary", label: `VITRUVIUM.Tab.${id}`, cssClass: id === (process.argv[3] ?? "domains") ? "active" : "" }));
const ctx = {
  actor: { name: "Эльза Хорн", img: "icons/svg/mystery-man.svg" },
  system: { player: "Гера" }, isCharacter: true, editable: true, isGM: true,
  characteristics: chars,
  inspiration: { value: 3, max: 6, pips: [1,2,3,4,5,6].map(n => ({ n, on: n <= 3 })) },
  inspirationIcon: "systems/vitruvium/assets/icons/vdohnovenie.svg",
  levels: [["common",3,"Обычный"],["rare",6,"Редкий"],["outstanding",9,"Выдающийся"],["legendary",12,"Легендарный"]].map(([key,points,label]) => ({ key, points, label, hint: get(`VITRUVIUM.Level.${key}Hint`), active: key === "rare" })),
  budget: [["charPoints",4,6],["domainCount",2,6],["domainPoints",7,6],["attributes",2,6],["property",3,6]].map(([k,v,m]) => ({ label: get(`VITRUVIUM.Budget.${k}`), value: v, max: m, over: k === "domainCount" && v > m, start: k !== "domainCount" })),
  domains: [
    { id: "a", name: "Торговля", img: "icons/svg/book.svg", level: 3, slots: 6, pips: [1,2,3].map(n => ({ n, on: true })), abilities: [{ name: "Путевой промысел" }, { name: "Ярмарочные продажи" }, { name: "Антиквар" }], expanded: false },
    { id: "b", name: "Скрытность", img: "icons/svg/book.svg", level: 1, slots: 2, pips: [1,2,3].map(n => ({ n, on: n <= 1 })), abilities: [{ name: "Тихий шаг" }, { name: "Взлом замков" }, { name: "Затеряться в толпе" }], overAbilities: true, expanded: true, description: "<p>Умение оставаться незамеченной.</p>" }
  ],
  attributes: [{ id: "c", name: "Одиночка", img: "icons/svg/aura.svg" }, { id: "d", name: "Латинский язык", img: "icons/svg/aura.svg" }],
  property: [{ id: "e", name: "Револьвер", img: "icons/svg/chest.svg", statuses: [{ name: "Разряженная обойма" }], levels: [{ name: "Патроны", value: 2, max: 6 }], description: "<p>Старый, но надёжный.</p>", hasBody: true }],
  statuses: [{ id: "s1", name: "Ранение в плечо", img: "icons/svg/daze.svg", statuses: [], levels: [] }],
  levelsList: [{ id: "l1", name: "Репутация в коллективе", img: "icons/svg/upgrade.svg", counter: { value: 11, max: 12 }, statuses: [], levels: [] }],
  aspects: [{ id: "a1", name: "Дисциплина", subject: "Корабль «Эльскаринна»", img: "icons/svg/target.svg", expanded: true, hasBody: true,
    counter: { value: 1, max: null, label: "Нормально" }, statuses: [{ name: "На грани мятежа" }],
    scale: [{ value: 3, label: "Идеально" }, { value: 2, label: "Хорошо" }, { value: 1, label: "Нормально", on: true }] }],
  canRoll: true, canEditInspiration: true, modeBrief: process.env.MODE === "brief",
  tabs
};
const P = (i, r) => { const a = (-90 + i * 60) * Math.PI / 180; return [130 + r * Math.cos(a), 130 + r * Math.sin(a)]; };
const poly = rs => rs.map((r, i) => P(i, r).map(n => n.toFixed(1)).join(",")).join(" ");
const order = ["physique","movement","attention","thinking","influence","will"];
const byKey = Object.fromEntries(chars.map(c => [c.key, c]));
const vr = order.map(k => 90 * byKey[k].value / 3);
ctx.brief = {
  radar: { size: 260, center: 130, points: 4,
    rings: [1,2,3].map(n => poly(Array(6).fill(30 * n))),
    spokes: order.map((_, i) => { const [x, y] = P(i, 90); return { x, y }; }),
    shape: poly(vr), dots: vr.map((r, i) => { const [x, y] = P(i, r); return { x, y }; }),
    axes: order.map((k, i) => { const [x, y] = P(i, 122); return { ...byKey[k], left: x / 2.6, top: y / 2.6 }; }) },
  attributes: ctx.attributes, domains: [{ id: "a", name: "Торговля", level: 3, abilities: "Антиквар" }, { id: "b", name: "Скрытность", level: 1 }],
  property: [{ id: "e", name: "Револьвер" }], statuses: [{ id: "s1", name: "Ранение в плечо" }], levels: [{ id: "l1", name: "Репутация в коллективе", value: 11, max: 12 }],
  aspects: [{ id: "a1", name: "Дисциплина", subject: "Корабль «Эльскаринна»", value: 1, current: "Нормально" }]
};
const parts = ["header","strip","brief","tabs","tab-description","tab-domains","tab-attributes","tab-property","tab-states","tab-notes"];
const html = parts.map(p => tpl(`templates/actor/${p}.hbs`)({ ...ctx, tab: tabs.find(t => `tab-${t.id}` === p) })).join("\n");
const css = readFileSync(sys("styles/vitruvium.css"), "utf8").replaceAll("../assets/", `file://${root}/system/assets/`);
const cuiCss = process.env.CUI ? readFileSync(process.env.CUI, "utf8") : "";
const theme = process.env.THEME ?? "default";
const motion = readFileSync(sys("module/sheets/motion.mjs"), "utf8");
// Простая проводка действий без Foundry: вкладки, режимы, раскрытие предметов.
const wire = `
const root = document.querySelector(".vitruvium-sheet");
root.classList.toggle("v-mode-brief", ${JSON.stringify(process.env.MODE === "brief")});
syncThumbs(root);
root.addEventListener("click", ev => {
  const t = ev.target.closest("[data-action]"); if ( !t ) return;
  const a = t.dataset.action;
  if ( a === "tab" ) {
    root.querySelectorAll(".v-tab").forEach(x => x.classList.toggle("active", x === t));
    root.querySelectorAll(".v-pane").forEach(x => x.classList.toggle("active", x.dataset.tab === t.dataset.tab));
    syncThumbs(root, { animate: true }); animateEnter(root.querySelector(".v-pane.active"));
  }
  if ( a === "setMode" ) {
    root.classList.toggle("v-mode-brief", t.dataset.mode === "brief");
    root.querySelectorAll("[data-action=setMode]").forEach(x => x.classList.toggle("active", x === t));
    syncThumbs(root, { animate: true });
  }
  if ( a === "itemToggle" ) { const li = t.closest("[data-item-id]"); toggleOpen(li, !li.classList.contains("open")); }
});
window.__ready = true;`;
const page = `<html><head><meta charset="utf-8"><style>${cuiCss}</style><style>${css} body{margin:0;background:#000} .application{position:absolute} .window-content{display:flex;flex-direction:column;gap:12px;height:900px}</style></head>
<body class="vitruvium-theme-${theme} ${process.env.CUI ? "crlngn-ui cui-font-t cui-font-ui crlngn-ws crlngn-sheets theme-dark" : ""}"><form class="vitruvium vitruvium-sheet actor application sheet standard-form" style="width:820px;left:10px;top:10px"><header class="window-header"><h1 class="window-title">Персонаж игрока: Эльза Хорн</h1></header><div class="window-content">${fix(html)}</div></form>
<script type="module">${motion.replace(/^export /gm, "")}\n${wire}</script></body></html>`;

const req = createRequire(import.meta.url);
let pw;
try { pw = req("playwright"); } catch { pw = req("playwright-core"); }
const browser = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const pg = await browser.newPage({ viewport: { width: 840, height: 940 } });
await pg.route("http://127.0.0.1:8123/system/**", r => {
  const file = path.join(root, decodeURIComponent(new URL(r.request().url()).pathname));
  try { r.fulfill({ body: readFileSync(file), contentType: file.endsWith(".svg") ? "image/svg+xml" : undefined }); }
  catch { r.fulfill({ status: 404 }); }
});
await pg.route("http://127.0.0.1:8123/preview.html", r => r.fulfill({ contentType: "text/html", body: page }));
await pg.goto("http://127.0.0.1:8123/preview.html");
await pg.waitForFunction(() => window.__ready);
await pg.waitForTimeout(300);
await pg.screenshot({ path: process.argv[2] ?? "preview.png" });
globalThis.__page = pg;
if ( process.env.SCRIPT ) await (await import(path.resolve(process.env.SCRIPT))).default(pg);
await browser.close();
console.log("ok");
