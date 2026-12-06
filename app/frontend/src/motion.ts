// Общие анимации: появление, плавная перестановка списков, ожидание конца анимации.
// Двигаем только transform и opacity: их браузер рисует на видеокарте, без рывков.

export const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";
export const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

export function prefersLessMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Дождаться, пока доиграют анимации самого элемента (и его ::before/::after).
// Детей не ждём: у скрытого ответа анимация может стоять на паузе вечно.
export async function animationsDone(element: Element): Promise<void> {
  const running = element.getAnimations({ subtree: true });
  for (const animation of running) {
    const effect = animation.effect;
    if (!(effect instanceof KeyframeEffect) || effect.target !== element) {
      continue;
    }
    try {
      await animation.finished;
    } catch {
      // Анимацию отменили (элемент убрали), ждать нечего.
    }
  }
}

// Элемент мягко выезжает снизу и проявляется.
export function appear(element: HTMLElement, delay: number): void {
  if (prefersLessMotion()) {
    return;
  }
  element.animate(
    [
      { opacity: 0, transform: "translateY(18px) scale(0.97)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: 560, delay: delay, easing: SPRING, fill: "backwards" },
  );
}

function idOf(element: Element): string {
  if (element instanceof HTMLElement && element.dataset.id !== undefined) {
    return element.dataset.id;
  }
  return "";
}

// Уже нарисованный элемент списка с этим id, если его можно оставить.
// Оценённые карточки и удаляемые заметки рисуем заново.
export function reusable(box: HTMLElement, id: string): HTMLElement | null {
  for (const child of box.children) {
    if (child instanceof HTMLElement && idOf(child) === id) {
      if (
        child.classList.contains("graded") ||
        child.classList.contains("removing")
      ) {
        return null;
      }
      return child;
    }
  }
  return null;
}

// Где элемент стоит внутри списка. Считаем от верха списка, а не экрана:
// соседний список может в это же время менять высоту.
function topInside(box: HTMLElement, child: Element): number {
  return child.getBoundingClientRect().top - box.getBoundingClientRect().top;
}

// Запомнить, где стоял каждый элемент списка (по data-id).
function rememberPlaces(box: HTMLElement): Map<string, number> {
  const places = new Map<string, number>();
  for (const child of box.children) {
    const id = idOf(child);
    if (id !== "") {
      places.set(id, topInside(box, child));
    }
  }
  return places;
}

// После перерисовки элементы доезжают со старого места на новое,
// а новые появляются. Так список не «прыгает».
function slideToNewPlaces(box: HTMLElement, before: Map<string, number>): void {
  for (const child of box.children) {
    if (!(child instanceof HTMLElement)) {
      continue;
    }
    const oldTop = before.get(idOf(child));
    if (oldTop === undefined) {
      appear(child, 0);
      continue;
    }
    const shift = oldTop - topInside(box, child);
    if (Math.abs(shift) > 0.5) {
      child.animate(
        [
          { transform: `translateY(${String(shift)}px)` },
          { transform: "none" },
        ],
        { duration: 480, easing: SPRING },
      );
    }
  }
}

// Высота контейнера меняется плавно и в такт с элементами,
// поэтому то, что ниже на странице, тоже не прыгает.
function resizeSmoothly(box: HTMLElement, oldHeight: number): void {
  const newHeight = box.offsetHeight;
  if (oldHeight === 0 || newHeight === 0 || oldHeight === newHeight) {
    return;
  }
  // Высота в анимации считается вместе с рамкой и отступами.
  box.style.boxSizing = "border-box";
  const animation = box.animate(
    [
      { height: `${String(oldHeight)}px` },
      { height: `${String(newHeight)}px` },
    ],
    { duration: 480, easing: SPRING },
  );
  animation.onfinish = function (): void {
    box.style.boxSizing = "";
  };
  animation.oncancel = animation.onfinish;
}

// Расставить элементы по порядку, не трогая тех, кто уже стоит на месте.
// Если вынуть элемент и вставить снова, браузер заново запустит его
// анимации (галочку, открытый ответ), поэтому лишний раз не двигаем.
function placeItems(box: HTMLElement, items: HTMLElement[]): void {
  const keep = new Set<Element>(items);
  for (const child of Array.from(box.children)) {
    if (!keep.has(child)) {
      child.remove();
    }
  }
  let index = 0;
  for (const item of items) {
    const current = box.children.item(index);
    if (current !== item) {
      box.insertBefore(item, current);
    }
    index++;
  }
}

// Заменить содержимое списка красиво: ушедшие тают, оставшиеся
// переезжают, новые появляются. При первой отрисовке по очереди.
export async function morphList(
  box: HTMLElement,
  items: HTMLElement[],
): Promise<void> {
  if (prefersLessMotion()) {
    placeItems(box, items);
    return;
  }
  const firstTime = box.childElementCount === 0;

  const stays = new Set<string>();
  for (const item of items) {
    stays.add(idOf(item));
  }
  // Уходящие элементы сначала тают. Улетевшие карточки и удалённые
  // заметки уже скрыты своей анимацией, их не трогаем.
  const fading: Promise<void>[] = [];
  for (const child of box.children) {
    const hidden =
      child.classList.contains("graded") ||
      child.classList.contains("removing");
    if (!stays.has(idOf(child)) && !hidden) {
      child.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "scale(0.96)" },
        ],
        { duration: 200, easing: "ease-in", fill: "forwards" },
      );
      fading.push(animationsDone(child));
    }
  }
  await Promise.all(fading);

  const before = rememberPlaces(box);
  const oldHeight = box.offsetHeight;
  placeItems(box, items);

  if (firstTime) {
    let delay = 0;
    for (const item of items) {
      appear(item, delay);
      delay += 70;
    }
    return;
  }
  slideToNewPlaces(box, before);
  resizeSmoothly(box, oldHeight);
}

// Короткий «подскок» числа, когда оно изменилось.
export function bump(element: HTMLElement): void {
  if (prefersLessMotion()) {
    return;
  }
  element.animate(
    [
      { transform: "none" },
      { transform: "translateY(-3px) scale(1.25)", offset: 0.35 },
      { transform: "none" },
    ],
    { duration: 520, easing: EASE_OUT },
  );
}

// Число «набегает» от нуля до значения.
export function countUp(element: HTMLElement, target: number): void {
  if (prefersLessMotion() || target === 0) {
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
