/** Порядок осей радара по часовой стрелке, начиная сверху. */
const RADAR_ORDER = ["physique", "movement", "attention", "thinking", "influence", "will"];
const R = 90;          // радиус внешнего кольца, соответствует максимуму характеристики
const C = 130;         // центр SVG
const LABEL_R = 122;   // радиус подписей

/** Точка на оси i радара на расстоянии r от центра. */
function point(i, r) {
  const a = (-90 + i * 60) * Math.PI / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function poly(rs) {
  return rs.map((r, i) => point(i, r).map(n => n.toFixed(1)).join(",")).join(" ");
}

/**
 * Данные краткого листа: радар и карточки характеристик, атрибуты, домены,
 * имущество, статусы, уровни и аспекты. Краткий лист — режим листа персонажа,
 * переключается крупным переключателем в шапке.
 */
export function prepareBrief(actor, characteristics) {
  const system = actor.system;
  const cfg = CONFIG.VITRUVIUM;
  const max = cfg.limits.characteristic.max;
  const items = actor.items.contents.sort((a, b) => (a.sort || 0) - (b.sort || 0));
  const byKey = Object.fromEntries(characteristics.map(c => [c.key, c]));

  const axes = RADAR_ORDER.map((key, i) => {
    const [x, y] = point(i, LABEL_R);
    const c = byKey[key];
    return { ...c, left: (x / (2 * C) * 100).toFixed(2), top: (y / (2 * C) * 100).toFixed(2) };
  });
  const valueR = RADAR_ORDER.map(k => R * Math.clamp(byKey[k].value, 0, max) / max);
  const radar = {
    size: 2 * C,
    rings: [1, 2, 3].map(n => poly(Array(6).fill(R * n / max))),
    spokes: RADAR_ORDER.map((_, i) => {
      const [x, y] = point(i, R);
      return { x: x.toFixed(1), y: y.toFixed(1) };
    }),
    shape: poly(valueR),
    dots: valueR.map((r, i) => {
      const [x, y] = point(i, r);
      return { x: x.toFixed(1), y: y.toFixed(1) };
    }),
    center: C,
    axes,
    points: system.budget.charPoints
  };

  const level = cfg.levels[system.level];
  const tooltipList = list => list.filter(s => s?.name).map(s => s.name).join(", ");
  const ofType = type => items.filter(i => i.type === type);

  return {
    level: level ? { label: game.i18n.localize(level.label), points: level.points } : null,
    radar,
    attributes: ofType("attribute").map(i => ({ id: i.id, name: i.name })),
    domains: ofType("domain").map(i => ({
      id: i.id, name: i.name,
      level: i.system.level,
      abilities: tooltipList(i.system.abilities)
    })),
    property: ofType("property").map(i => ({
      id: i.id, name: i.name,
      statuses: tooltipList(i.system.statuses ?? [])
    })),
    statuses: ofType("status").map(i => ({ id: i.id, name: i.name })),
    levels: ofType("level").map(i => ({ id: i.id, name: i.name, value: i.system.value, max: i.system.max })),
    aspects: ofType("aspect").map(i => ({
      id: i.id, name: i.name,
      subject: i.system.subject,
      value: i.system.value,
      current: i.system.current
    }))
  };
}

/** Открыть лист актера сразу в режиме краткого листа. */
export function openBrief(actor) {
  const sheet = actor.sheet;
  if ( typeof sheet.setMode === "function" ) sheet.setMode("brief", { render: false });
  return sheet.render({ force: true });
}

export default { prepareBrief, open: openBrief };
