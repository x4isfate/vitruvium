/**
 * Миграция 0.3: статусы, уровни и аспекты из списков актера переезжают в предметы.
 * Списки в актере после переноса очищаются, поэтому повторный запуск ничего не делает.
 */

const DEFAULT_IMG = {
  status: "icons/svg/daze.svg",
  level: "icons/svg/upgrade.svg",
  aspect: "icons/svg/target.svg"
};

/** Данные предметов из старых списков актера. */
export function legacyItems(system) {
  const items = [];
  for ( const s of system?.statuses ?? [] ) {
    if ( !s?.name?.trim() ) continue;
    items.push({ type: "status", name: s.name.trim(), img: DEFAULT_IMG.status });
  }
  for ( const l of system?.levels ?? [] ) {
    if ( !l?.name?.trim() ) continue;
    items.push({ type: "level", name: l.name.trim(), img: DEFAULT_IMG.level, system: { value: l.value ?? 0, max: l.max ?? null } });
  }
  for ( const a of system?.aspects ?? [] ) {
    if ( !a?.name?.trim() ) continue;
    items.push({
      type: "aspect", name: a.name.trim(), img: DEFAULT_IMG.aspect,
      system: { subject: a.subject ?? "", value: a.value ?? 0, scale: a.scale ?? [], statuses: (a.statuses ?? []).filter(Boolean) }
    });
  }
  return items;
}

function hasLegacy(system) {
  return ["statuses", "levels", "aspects"].some(k => (system?.[k]?.length ?? 0) > 0);
}

/** Перенести списки одного актера в предметы. */
export async function migrateActor(actor) {
  const system = actor._source?.system ?? actor.system;
  if ( !hasLegacy(system) ) return false;
  const items = legacyItems(system);
  if ( items.length ) await actor.createEmbeddedDocuments("Item", items, { renderSheet: false });
  await actor.update({ "system.statuses": [], "system.levels": [], "system.aspects": [] });
  return true;
}

/** Все актеры мира и несвязанные токены на сценах. Запускает только активный мастер. */
export async function migrateWorld() {
  if ( !game.user.isActiveGM ) return;
  let n = 0;
  for ( const actor of game.actors ) {
    try { if ( await migrateActor(actor) ) n++; }
    catch(err) { console.error(`Vitruvium | не удалось перенести списки актера ${actor.name}`, err); }
  }
  for ( const scene of game.scenes ) {
    for ( const token of scene.tokens ) {
      if ( token.actorLink || !token.actor ) continue;
      try { if ( await migrateActor(token.actor) ) n++; }
      catch(err) { console.error(`Vitruvium | не удалось перенести списки токена ${token.name}`, err); }
    }
  }
  if ( n ) {
    console.log(`Vitruvium | статусы, уровни и аспекты перенесены в предметы у ${n} актеров`);
    ui.notifications.info(game.i18n.format("VITRUVIUM.Migration.done", { n }));
  }
}

/** Актера, созданного из старого файла или компендиума, переносим сразу после создания. */
export function registerMigrationHooks() {
  Hooks.on("createActor", (actor, options, userId) => {
    if ( userId !== game.user.id ) return;
    if ( hasLegacy(actor._source?.system) ) migrateActor(actor);
  });
}
