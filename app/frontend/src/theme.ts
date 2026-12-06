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
    // Плавная смена цветов только на время переключения.
    document.documentElement.classList.add("theme-switching");
    showTheme(toggle, next);
    saveTheme(next);
    setTimeout(() => {
      document.documentElement.classList.remove("theme-switching");
    }, 400);
  });
}
