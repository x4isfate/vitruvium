/**
 * Темы листов. Тема — класс на <body>: vitruvium-theme-<id>. Стили темы переопределяют
 * переменные --v-* и рамку окон «ВИТРУВИЯ». Модуль может добавить свою тему в
 * CONFIG.VITRUVIUM.themes в хуке "init" и положить стили под свой класс.
 */

export function registerThemes() {
  const themes = CONFIG.VITRUVIUM.themes;
  game.settings.register("vitruvium", "sheetTheme", {
    name: "VITRUVIUM.Settings.theme",
    hint: "VITRUVIUM.Settings.themeHint",
    scope: "client",
    config: true,
    type: String,
    default: "default",
    // Регистрируем в хуке "setup", когда модули уже добавили свои темы в "init".
    choices: Object.fromEntries(Object.entries(themes).map(([id, t]) => [id, t.label])),
    onChange: () => applyTheme()
  });
  return themes;
}

/** Поставить на <body> класс выбранной темы. */
export function applyTheme(id) {
  const themes = CONFIG.VITRUVIUM.themes;
  let theme = id;
  if ( !theme ) {
    try { theme = game.settings.get("vitruvium", "sheetTheme"); } catch { theme = "default"; }
  }
  if ( !(theme in themes) ) theme = "default";
  const body = document.body;
  for ( const key of Object.keys(themes) ) body.classList.remove(`vitruvium-theme-${key}`);
  body.classList.add(`vitruvium-theme-${theme}`);
  return theme;
}
