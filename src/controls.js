export function setupDock($) {
  const top = $("topDock"),
    bottom = $("bottomDock");
  const svg = (path) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24">' + path + "</svg>";
  const icons = {
    sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    rent: '<path d="M6 4h12M6 8.5h12M7 4h3a4.5 4.5 0 0 1 0 9H7l8 7"/>',
    layer: '<path d="M2 7l10-5 10 5-10 5zm0 5 10 5 10-5M2 17l10 5 10-5"/>',
  };
  const tools = document.querySelector(".tools"),
    rent = $("rent"),
    views = document.querySelector("nav.bar");
  // Preserve the original input elements and their native handlers.
  const replaceDetails = (details, title) => {
    const section = document.createElement("section");
    section.id = details.id;
    section.className = details.className;
    const summary = details.querySelector("summary");
    if (title) {
      const heading = document.createElement("div");
      heading.className = "rentSummary";
      while (summary.firstChild) heading.append(summary.firstChild);
      section.append(heading);
    }
    summary.remove();
    while (details.firstChild) section.append(details.firstChild);
    details.replaceWith(section);
    return section;
  };
  const layerBox = replaceDetails(tools, false),
    rentBox = replaceDetails(rent, true);
  const layerGrid = document.createElement("div");
  layerGrid.className = "layerGrid";
  layerBox.prepend(layerGrid);
  for (const l of layerBox.querySelectorAll("label:not([for])"))
    layerGrid.append(l);
  $("basis").setAttribute("aria-label", "Area for rent calculation");

  let active = null,
    pinned = false,
    dragging = false,
    leaveTimer = 0;
  function dismiss(restore = false) {
    clearTimeout(leaveTimer);
    const old = active;
    if (old === null) return;
    active = null;
    pinned = dragging = false;
    old.panel.hidden = true;
    old.key.setAttribute("aria-expanded", "false");
    if (restore) old.key.focus({ preventScroll: true });
  }
  function open(item, pin) {
    clearTimeout(leaveTimer);
    if (item.panel.hidden) {
      dismiss();
      active = item;
      item.panel.hidden = false;
      item.key.setAttribute("aria-expanded", "true");
    }
    pinned = pin;
  }
  function later() {
    clearTimeout(leaveTimer);
    if (active === null || pinned || dragging) return;
    leaveTimer = setTimeout(() => {
      if (
        active === null ||
        pinned ||
        dragging ||
        active.panel.matches(":hover") ||
        active.key.matches(":hover")
      )
        return;
      dismiss();
    }, 290);
  }
  function create(id, title, content, extra) {
    const parent = top;
    const key = document.createElement("button"),
      panel = document.createElement("section");
    key.type = "button";
    key.className = "key";
    key.id = id + "Key";
    key.setAttribute("aria-label", title);
    key.innerHTML = svg(icons[id]);
    key.setAttribute("aria-expanded", "false");
    key.setAttribute("aria-controls", id + "Panel");
    panel.className = "pop";
    panel.id = id + "Panel";
    panel.setAttribute("aria-label", title);
    panel.hidden = true;
    panel.innerHTML =
      '<div class="panelTitle"><b>' +
      title +
      '</b><button class="dismiss" aria-label="Close ' +
      title +
      '">' +
      svg('<path d="M6 6l12 12M18 6 6 18"/>') +
      "</button></div>";
    panel.append(content);
    if (extra) panel.append(extra);
    parent.append(key, panel);
    const item = { key, panel };
    key.onpointerenter = (e) => {
      if (
        e.pointerType === "mouse" &&
        e.buttons === 0 &&
        dragging === false &&
        pinned === false
      )
        open(item, false);
    };
    key.onpointerleave = later;
    panel.onpointerenter = () => clearTimeout(leaveTimer);
    panel.onpointerleave = later;
    key.onclick = () =>
      active === item && pinned ? dismiss() : open(item, true);
    panel.querySelector(".dismiss").onclick = () => dismiss(true);
    panel.addEventListener("pointerdown", (e) => {
      clearTimeout(leaveTimer);
      dragging = true;
      if (e.target.matches("select,input[type=date],input[type=number]"))
        pinned = true;
    });
    panel.addEventListener("focusin", (e) => {
      if (e.target.matches(":focus-visible") && dragging === false)
        pinned = true;
    });
    return item;
  }
  create("sun", "Time & daylight", $("solar"));
  create("rent", "Monthly rent", rentBox);
  create("layer", "Layers & sections", layerBox, $("stock"));

  bottom.append(views, $("walkbar"));
  bottom.append($("buildLaunch"));
  views.addEventListener("click", (e) => {
    if (e.target.closest("button")) dismiss();
  });
  $("walkbar").addEventListener("click", () => dismiss());
  $("reset").addEventListener("click", () => dismiss());
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        active &&
        active.key.contains(e.target) === false &&
        active.panel.contains(e.target) === false
      )
        dismiss();
    },
    true,
  );
  for (const event of ["pointerup", "pointercancel"])
    document.addEventListener(
      event,
      () => {
        if (dragging) {
          dragging = false;
          later();
        }
      },
      true,
    );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && active) {
        e.preventDefault();
        e.stopImmediatePropagation();
        dismiss(true);
      }
      if (e.key === "h" || e.key === "H") dismiss();
    },
    true,
  );
  document.addEventListener("focusin", (e) => {
    if (
      active &&
      active.panel.contains(e.target) === false &&
      active.key.contains(e.target) === false
    )
      dismiss();
  });
  $("buildLaunch").addEventListener("click", () => dismiss(), true);
  $("cleanView").addEventListener("click", () => dismiss(), true);
}
