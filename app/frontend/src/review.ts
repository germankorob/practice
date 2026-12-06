// Очередь повторения: карточки, оценки со штампом и управление с клавиатуры.
import { api, type Card, type Grade, type Review } from "./api";
import { formatDay } from "./format";
import {
  animationsDone,
  morphList,
  prefersLessMotion,
  reusable,
} from "./motion";
import { button, need, onClick, showStatus } from "./ui";

const GRADES: Grade[] = ["again", "hard", "good", "easy"];

const GRADE_LABELS: Record<Grade, string> = {
  again: "не помню",
  hard: "с трудом",
  good: "помню",
  easy: "легко",
};

// После оценки последней карточки — конфетти (но не при обычной загрузке).
let celebrateNext = false;

// Короткое подтверждение внизу экрана: что случилось с карточкой.
function showSaved(review: Review): void {
  let text = `Сохранено. Следующий показ: ${formatDay(review.next_due)}.`;
  if (review.interval === 0) {
    text = "Сохранено. Карточка вернётся сегодня.";
  }
  const toast = showStatus(text, "ok", 3500);
  toast.dataset.grade = review.grade;
}

function cardItem(card: Card, refreshAll: () => Promise<void>): HTMLDivElement {
  const wrap = document.createElement("div");
  wrap.className = "card";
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
      // Штамп и уход карточки идут, пока запрос летит на сервер.
      wrap.dataset.stamp = GRADE_LABELS[grade];
      wrap.classList.add("graded", `graded-${grade}`);
      let review: Review;
      try {
        const results = await Promise.all([
          api.grade(card.id, grade),
          animationsDone(wrap),
        ]);
        review = results[0];
      } catch (error) {
        // Не сохранилось: карточка возвращается на место.
        wrap.classList.remove("graded", `graded-${grade}`);
        throw error;
      }
      if (grade === "again") {
        // Карточка остаётся: штамп гаснет, ответ задвигается.
        wrap.classList.add("unstamp");
        await animationsDone(wrap);
        wrap.classList.remove("graded", "graded-again", "unstamp");
        answer.open = false;
      }
      celebrateNext = true;
      await refreshAll();
      showSaved(review);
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
  done.dataset.id = "done";
  done.innerHTML =
    '<svg viewBox="0 0 52 52" aria-hidden="true">' +
    '<circle cx="26" cy="26" r="24" pathLength="100"/>' +
    '<path d="M15 27 l7 7 l15 -16" pathLength="100"/></svg>';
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
    // Долетело — убираем, чтобы не копились.
    piece.addEventListener("animationend", function () {
      piece.remove();
    });
    box.append(piece);
  }
}

export async function refreshQueue(
  refreshAll: () => Promise<void>,
): Promise<void> {
  const cards = await api.queue();
  const box = need("#queue");
  if (cards.length === 0) {
    // Галочка уже на месте: не рисуем её заново.
    if (reusable(box, "done") === null) {
      const done = emptyQueue();
      await morphList(box, [done]);
      if (celebrateNext) {
        confetti(done);
      }
    }
    celebrateNext = false;
    return;
  }
  celebrateNext = false;
  // Карточки, что уже на экране, оставляем как есть (с открытым ответом).
  const items: HTMLElement[] = [];
  for (const card of cards) {
    const existing = reusable(box, card.id);
    if (existing === null) {
      items.push(cardItem(card, refreshAll));
    } else {
      items.push(existing);
    }
  }
  await morphList(box, items);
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
