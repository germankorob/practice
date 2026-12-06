// Тёмная (по умолчанию) и светлая тема. Выбор запоминается в браузере.
const THEME_KEY = "recall-theme";

function savedTheme(): string {
  try {
    const value = localStorage.getItem(THEME_KEY);
    if (value === "light") {
      return "light";
    }
  } catch {
    // Хранилище недоступно — просто тёмная тема.
  }
  return "dark";
}

function saveTheme(theme: string): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Не запомнили — не страшно, тема всё равно переключилась.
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

// Новая тема расходится кругом от кнопки. Браузер делает снимок страницы
// и плавно открывает новый вид поверх старого, без перерисовки на каждом кадре.
function revealTheme(toggle: HTMLButtonElement, theme: string): void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("startViewTransition" in document)) {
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
  // Пока открывается новая тема, кнопки не перекрашиваются сами по себе.
  const root = document.documentElement;
  root.classList.add("theme-changing");
  const transition = document.startViewTransition(function () {
    showTheme(toggle, theme);
  });
  void transition.finished.finally(function () {
    root.classList.remove("theme-changing");
  });
  transition.ready
    .then(function () {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${String(x)}px ${String(y)}px)`,
            `circle(${String(radius)}px at ${String(x)}px ${String(y)}px)`,
          ],
        },
        {
          duration: 700,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(function () {
      // Переход прервали — тема всё равно уже сменилась.
    });
}

export function setUpThemeToggle(): void {
  const toggle = document.querySelector<HTMLButtonElement>("#theme-toggle");
  if (!toggle) {
    return;
  }
  showTheme(toggle, savedTheme());
  toggle.addEventListener("click", () => {
    let next = "light";
    if (document.documentElement.dataset.theme === "light") {
      next = "dark";
    }
    saveTheme(next);
    revealTheme(toggle, next);
  });
}
