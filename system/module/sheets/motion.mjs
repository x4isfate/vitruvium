/**
 * Плавность листа. Foundry перерисовывает части листа целиком, поэтому CSS-переходы
 * на новых элементах не срабатывают. Здесь запоминаем состояние до перерисовки и после
 * неё проигрываем короткие анимации для того, что изменилось.
 *
 * - [data-anim-key]: отметка или число. Включилась, выключилась или поменяла текст.
 * - [data-seg] с .v-seg-thumb внутри: подложка едет к активной кнопке.
 */

const reduced = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Снимок отметок и подложек до перерисовки. */
export function captureMotion(root) {
  if ( !root?.querySelectorAll ) return null;
  const marks = new Map();
  for ( const el of root.querySelectorAll("[data-anim-key]") ) {
    marks.set(el.dataset.animKey, { on: el.classList.contains("on"), text: el.textContent.trim() });
  }
  const thumbs = new Map();
  for ( const seg of root.querySelectorAll("[data-seg]") ) {
    const thumb = seg.querySelector(":scope > .v-seg-thumb");
    if ( thumb?.style.width ) thumbs.set(seg.dataset.seg, { x: thumb.style.getPropertyValue("--x"), w: thumb.style.width });
  }
  return { marks, thumbs };
}

/** После перерисовки: отметить изменившееся и довести подложки от старого места. */
export function playMotion(root, snapshot) {
  if ( !root ) return;
  if ( snapshot && !reduced() ) {
    for ( const el of root.querySelectorAll("[data-anim-key]") ) {
      const prev = snapshot.marks.get(el.dataset.animKey);
      if ( !prev ) continue;
      const on = el.classList.contains("on");
      let cls = null;
      if ( prev.on !== on ) cls = on ? "v-anim-on" : "v-anim-off";
      else if ( prev.text !== el.textContent.trim() ) cls = "v-anim-bump";
      if ( cls ) restartClass(el, cls);
    }
    for ( const seg of root.querySelectorAll("[data-seg]") ) {
      const prev = snapshot.thumbs.get(seg.dataset.seg);
      const thumb = seg.querySelector(":scope > .v-seg-thumb");
      if ( !prev || !thumb ) continue;
      thumb.style.transition = "none";
      thumb.style.setProperty("--x", prev.x);
      thumb.style.width = prev.w;
    }
  }
  syncThumbs(root, { animate: Boolean(snapshot) });
}

/** Поставить подложку каждого переключателя под активную кнопку. */
export function syncThumbs(root, { animate = false } = {}) {
  if ( !root?.querySelectorAll ) return;
  const segs = [...root.querySelectorAll("[data-seg]")];
  if ( !segs.length ) return;
  // Чтение размеров отдельно от записи, чтобы не дёргать раскладку в цикле.
  const plan = segs.map(seg => {
    const thumb = seg.querySelector(":scope > .v-seg-thumb");
    const active = seg.querySelector(":scope > .active");
    if ( !thumb ) return null;
    if ( !active || !active.offsetWidth ) return { thumb, hide: true };
    return { thumb, x: active.offsetLeft, w: active.offsetWidth };
  }).filter(Boolean);
  if ( animate && !reduced() ) plan.forEach(p => p.thumb.getBoundingClientRect());
  for ( const p of plan ) {
    p.thumb.style.transition = animate && !reduced() ? "" : "none";
    if ( p.hide ) { p.thumb.style.opacity = "0"; continue; }
    p.thumb.style.opacity = "";
    p.thumb.style.setProperty("--x", `${p.x}px`);
    p.thumb.style.width = `${p.w}px`;
  }
  if ( !animate ) {
    // Вернуть переходы со следующего кадра, когда подложка уже стоит на месте.
    requestAnimationFrame(() => plan.forEach(p => { p.thumb.style.transition = ""; }));
  }
}

/** Мягкое появление панели или вкладки. */
export function animateEnter(el) {
  if ( !el || reduced() ) return;
  restartClass(el, "v-enter");
}

/** Развернуть или свернуть строку списка. Высота анимируется через grid-template-rows. */
export function toggleOpen(li, open) {
  li.classList.toggle("open", open);
  const btn = li.querySelector("[data-action='itemToggle']");
  btn?.setAttribute("aria-expanded", String(open));
}

function restartClass(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  el.addEventListener("animationend", () => el.classList.remove(cls), { once: true });
}
