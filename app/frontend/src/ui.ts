import { ApiError } from "./api";
import { animationsDone, EASE_OUT, prefersLessMotion } from "./motion";

export function need(selector: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`нет элемента: ${selector}`);
  }
  return el;
}

export function field(form: FormData, name: string): string {
  const value = form.get(name);
  if (typeof value === "string") {
    return value;
  }
  return "";
}

// Проверка версии не даёт старому таймеру скрыть новое сообщение.
let statusVersion = 0;
let hideTimer = 0;

export function showStatus(
  text: string,
  state: string,
  hideAfterMs: number,
): HTMLElement {
  const statusBar = need("#status");
  const wasShown =
    statusBar.textContent !== "" && !statusBar.classList.contains("leaving");
  statusVersion++;
  window.clearTimeout(hideTimer);
  statusBar.classList.remove("leaving");
  statusBar.dataset.state = state;
  delete statusBar.dataset.grade;
  statusBar.textContent = text;
  if (wasShown && !prefersLessMotion()) {
    statusBar.animate([{ scale: "1" }, { scale: "1.05" }, { scale: "1" }], {
      duration: 320,
      easing: EASE_OUT,
    });
  }
  if (hideAfterMs > 0) {
    hideTimer = window.setTimeout(clearStatus, hideAfterMs);
  }
  return statusBar;
}

// Без токена прячем всё, кроме шапки и формы входа.
// Если токен уже вводили и он не подошёл, говорим об этом прямо в форме.
function lockApp(): void {
  const form = need("#token-form");
  const hint = need("#token-hint");
  document.body.classList.add("locked");
  clearStatus();
  if (form.dataset.tried === "yes") {
    hint.textContent = "Токен не подошёл. Проверьте его в файле .env.";
    hint.dataset.state = "error";
  }
  form.hidden = false;
  form.querySelector("input")?.focus();
}

// Токен подошёл: возвращаем приложение.
export function unlockApp(): void {
  document.body.classList.remove("locked");
  need("#token-form").hidden = true;
}

export function showError(error: unknown): void {
  if (error instanceof ApiError && error.status === 401) {
    lockApp();
    return;
  }
  if (error instanceof ApiError) {
    showStatus(`Ошибка: ${error.message}`, "error", 0);
  } else {
    showStatus("Что-то пошло не так", "error", 0);
  }
}

function emptyStatus(statusBar: HTMLElement): void {
  statusBar.classList.remove("leaving");
  statusBar.textContent = "";
  delete statusBar.dataset.state;
  delete statusBar.dataset.grade;
}

export function clearStatus(): void {
  const statusBar = need("#status");
  if (statusBar.textContent === "" || statusBar.classList.contains("leaving")) {
    return;
  }
  const version = statusVersion;
  statusBar.classList.add("leaving");
  void animationsDone(statusBar).then(function () {
    if (version === statusVersion) {
      emptyStatus(statusBar);
    }
  });
}

export function clearError(): void {
  if (need("#status").dataset.state === "error") {
    clearStatus();
  }
}

export function onClick(
  button: HTMLButtonElement,
  action: () => Promise<void>,
): void {
  button.addEventListener("click", () => {
    button.disabled = true;
    clearError();
    action()
      .catch(showError)
      .finally(() => {
        button.disabled = false;
      });
  });
}

export function button(text: string, testId: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = text;
  el.dataset.testid = testId;
  return el;
}
