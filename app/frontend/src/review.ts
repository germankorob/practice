// Очередь повторения: карточки, оценки со штампом и управление с клавиатуры.
import { api, type Card, type Grade, type Review } from "./api";
import { formatDay } from "./format";
import { button, need, onClick } from "./ui";

const GRADES: Grade[] = ["again", "hard", "good", "easy"];

const GRADE_LABELS: Record<Grade, string> = {
  again: "не помню",
  hard: "с трудом",
  good: "помню",
  easy: "легко",
};

// После оценки последней карточки — конфетти (но не при обычной загрузке).
let celebrateNext = false;

// Сколько длится анимация штампа и ухода карточки (как в style.css).
const LEAVE_MS = 520;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function prefersLessMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Короткое подтверждение под заголовком: что случилось с карточкой.
function showSaved(review: Review): void {
  const toast = need("#status");
  toast.dataset.state = "ok";
  toast.dataset.grade = review.grade;
  if (review.interval === 0) {
    toast.textContent = "Сохранено. Карточка вернётся сегодня.";
  } else {
    toast.textContent = `Сохранено. Следующий показ — ${formatDay(review.next_due)}.`;
  }
}

function cardItem(
  card: Card,
  index: number,
  refreshAll: () => Promise<void>,
): HTMLDivElement {
  const wrap = document.createElement("div");
  wrap.className = "card";
  wrap.style.setProperty("--i", String(index));
  wrap.dataset.testid = "queue-card";
  wrap.dataset.id = card.id;

  const front = document.createElement("p");
  front.className = "front";
  front.textContent = card.front;

  // Ответ спрятан: сначала нужно попробовать вспомнить самому.
  const answer = document.createElement("details");
  answer.className = "answer";
  const summary = document.createElement("summary");
  summary.textContent = "Показать ответ";
  const back = document.createElement("p");
  back.className = "back";
  back.textContent = card.back;
  answer.append(summary, back);

  const buttons = document.createElement("div");
  buttons.className = "grade-buttons";
  let number = 1;
  for (const grade of GRADES) {
    const gradeButton = button(GRADE_LABELS[grade], `grade-${grade}`);
    gradeButton.className = `grade grade-${grade}`;
    gradeButton.dataset.key = String(number);
    gradeButton.setAttribute("aria-label", `Оценить: ${GRADE_LABELS[grade]}`);
    onClick(gradeButton, async () => {
      // Сначала штамп и уход карточки, параллельно — запрос на сервер.
      wrap.dataset.stamp = GRADE_LABELS[grade];
      wrap.classList.add("graded", `graded-${grade}`);
      let delay = LEAVE_MS;
      if (prefersLessMotion()) {
        delay = 0;
      }
      const results = await Promise.all([
        api.grade(card.id, grade),
        wait(delay),
      ]);
      celebrateNext = true;
      await refreshAll();
      showSaved(results[0]);
    });
    buttons.append(gradeButton);
    number++;
  }

  wrap.append(front, answer, buttons);
  return wrap;
}

function emptyQueue(): HTMLDivElement {
  const done = document.createElement("div");
  done.className = "queue-done";
  done.dataset.testid = "queue-empty";
  done.innerHTML =
    '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/>' +
    '<path d="M15 27 l7 7 l15 -16"/></svg>';
  const text = document.createElement("p");
  text.textContent = "На сегодня всё повторено.";
  done.append(text);
  return done;
}

const CONFETTI_COLORS = [
  "var(--good)",
  "var(--easy)",
  "var(--hard)",
  "var(--green)",
];

// Зелёное конфетти разлетается от галочки.
function confetti(box: HTMLElement): void {
  if (prefersLessMotion()) {
    return;
  }
  const pieces = 22;
  for (let i = 0; i < pieces; i++) {
    const piece = document.createElement("span");
    piece.className = "confetti";
    const angle = (i / pieces) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 60 + Math.random() * 90;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance - 20;
    piece.style.setProperty("--x", `${String(Math.round(x))}px`);
    piece.style.setProperty("--y", `${String(Math.round(y))}px`);
    piece.style.setProperty(
      "--r",
      `${String(Math.round(Math.random() * 540))}deg`,
    );
    piece.style.setProperty(
      "--c",
      CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? "var(--green)",
    );
    box.append(piece);
  }
}

export async function refreshQueue(
  refreshAll: () => Promise<void>,
): Promise<void> {
  const cards = await api.queue();
  const box = need("#queue");
  if (cards.length === 0) {
    const done = emptyQueue();
    box.replaceChildren(done);
    if (celebrateNext) {
      confetti(done);
    }
    celebrateNext = false;
    return;
  }
  celebrateNext = false;
  const items: HTMLDivElement[] = [];
  let index = 0;
  for (const card of cards) {
    items.push(cardItem(card, index, refreshAll));
    index++;
  }
  box.replaceChildren(...items);
}

// Пробел или Enter — показать ответ у первой карточки, 1–4 — поставить оценку.
export function setUpReviewKeys(): void {
  document.addEventListener("keydown", (event) => {
    const target = event.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement
    ) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const first = document.querySelector<HTMLElement>(
      "#queue .card:not(.graded)",
    );
    if (!first) {
      return;
    }
    if (event.key === " ") {
      const answer = first.querySelector("details");
      if (answer) {
        event.preventDefault();
        answer.open = !answer.open;
      }
      return;
    }
    const gradeButton = first.querySelector<HTMLButtonElement>(
      `button[data-key="${event.key}"]`,
    );
    if (gradeButton && !gradeButton.disabled) {
      event.preventDefault();
      gradeButton.click();
    }
  });
}
