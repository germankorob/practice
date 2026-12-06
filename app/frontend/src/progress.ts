// Публичная страница прогресса: только числа, без содержания личных заметок.
import "./style.css";
import "./progress.css";
import { api } from "./api";
import { dayWord } from "./format";
import { setUpThemeToggle } from "./theme";
import { need } from "./ui";

// Число «набегает» от нуля до значения — приятнее, чем просто появиться.
function countUp(element: HTMLElement, target: number): void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || target === 0) {
    element.textContent = String(target);
    return;
  }
  const duration = 900;
  const start = performance.now();
  function step(now: number): void {
    let share = (now - start) / duration;
    if (share > 1) {
      share = 1;
    }
    const eased = 1 - Math.pow(1 - share, 3);
    element.textContent = String(Math.round(target * eased));
    if (share < 1) {
      requestAnimationFrame(step);
    }
  }
  requestAnimationFrame(step);
}

async function showProgress(): Promise<void> {
  const progress = await api.publicProgress();
  countUp(need("[data-progress='cards_learned']"), progress.cards_learned);
  countUp(need("[data-progress='cards_total']"), progress.cards_total);
  countUp(need("[data-progress='reviews_total']"), progress.reviews_total);
  countUp(need("[data-progress='streak']"), progress.streak);
  need("[data-progress-unit='streak']").textContent =
    `${dayWord(progress.streak)} подряд`;

  // Полоска «выучено из всех» плавно заполняется.
  let share = 0;
  if (progress.cards_total > 0) {
    share = (progress.cards_learned / progress.cards_total) * 100;
  }
  const bar = need(".learned-bar span");
  requestAnimationFrame(() => {
    bar.style.width = `${String(Math.round(share))}%`;
  });
}

setUpThemeToggle();

showProgress().catch(() => {
  need("#progress-status").textContent = "Не удалось загрузить прогресс.";
});
