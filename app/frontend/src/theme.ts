const THEME_KEY = "recall-theme";

function savedTheme(): string {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === "light") {
      return "light";
    }
  } catch {
    // Если хранилище недоступно, используем тему по умолчанию.
  }
  return "dark";
}

function saveTheme(theme: string): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // При недоступном хранилище тема меняется только до перезагрузки.
  }
}

function showTheme(toggle: HTMLButtonElement, theme: string): void {
  document.documentElement.dataset.theme = theme;
  if (theme === "light") {
    toggle.textContent = "☾ Тёмная";
    toggle.setAttribute("aria-label", "Включить тёмную тему");
  } else {
    toggle.textContent = "☀ Светлая";
    toggle.setAttribute("aria-label", "Включить светлую тему");
  }
}

function nextFrame(): Promise<void> {
  return new Promise(function (resolve) {
    requestAnimationFrame(function () {
      resolve();
    });
  });
}

async function revealTheme(
  toggle: HTMLButtonElement,
  theme: string,
): Promise<void> {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    showTheme(toggle, theme);
    return;
  }
  const box = toggle.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );
  const ink = document.createElement("div");
  ink.className = "theme-ink";
  ink.dataset.to = theme;
  ink.style.left = `${String(x - radius)}px`;
  ink.style.top = `${String(y - radius)}px`;
  ink.style.width = `${String(radius * 2)}px`;
  ink.style.height = `${String(radius * 2)}px`;
  document.body.append(ink);

  try {
    const grow = ink.animate(
      [{ transform: "scale(0)" }, { transform: "scale(1)" }],
      {
        duration: 460,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "forwards",
      },
    );
    await grow.finished;
    document.documentElement.classList.add("theme-changing");
    showTheme(toggle, theme);
    // До снятия перекрытия браузер должен отрисовать новую тему.
    await nextFrame();
    await nextFrame();
    const fade = ink.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 320,
      easing: "ease-out",
      fill: "forwards",
    });
    await fade.finished;
  } catch {
    showTheme(toggle, theme);
  }
  document.documentElement.classList.remove("theme-changing");
  ink.remove();
}

export function setUpThemeToggle(): void {
  const toggle = document.querySelector<HTMLButtonElement>("#theme-toggle");
  if (!toggle) {
    return;
  }
  showTheme(toggle, savedTheme());
  toggle.addEventListener("click", () => {
    if (document.querySelector(".theme-ink")) {
      return;
    }
    let next = "light";
    if (document.documentElement.dataset.theme === "light") {
      next = "dark";
    }
    saveTheme(next);
    void revealTheme(toggle, next);
  });
}
