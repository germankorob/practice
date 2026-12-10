import "./fonts.css";
import "./style.css";
import "./motion.css";
import "./review.css";
import "./notes.css";
import "./toast.css";
import "./access.css";
import { api, saveToken } from "./api";
import { dayWord, parseTags } from "./format";
import { noteItem } from "./notes";
import { refreshQueue, setUpReviewKeys } from "./review";
import { setUpThemeToggle } from "./theme";
import { bump, countUp, morphList, reusable } from "./motion";
import {
  clearError,
  clearStatus,
  field,
  need,
  showError,
  showStatus,
  unlockApp,
} from "./ui";

let currentTag = "";

let justAddedId = "";

function setStat(name: string, value: number): void {
  const number = need(`[data-stat='${name}'] strong`);
  const text = String(value);
  if (number.textContent === "…") {
    countUp(number, value);
  } else if (number.textContent !== text) {
    number.textContent = text;
    bump(number);
  }
}

async function refreshStats(): Promise<void> {
  const stats = await api.stats();
  setStat("due_today", stats.due_today);
  setStat("due_week", stats.due_week);
  setStat("streak", stats.streak);
  need("[data-stat='due_today']").classList.toggle("hot", stats.due_today > 0);
  need("[data-stat='streak'] .unit").textContent =
    `${dayWord(stats.streak)} подряд`;
}

function filterByTag(tag: string): void {
  currentTag = tag;
  refreshNotes().catch(showError);
}

async function refreshNotes(): Promise<void> {
  let tag: string | undefined;
  if (currentTag !== "") {
    tag = currentTag;
  }
  const notes = await api.listNotes(tag);
  const list = need("#note-list");
  const items: HTMLElement[] = [];
  for (const note of notes) {
    let item = reusable(list, note.id);
    if (item === null) {
      item = noteItem(note, { refresh: refreshAll, filterByTag });
      if (note.id === justAddedId) {
        item.classList.add("just-added");
      }
    }
    items.push(item);
  }
  justAddedId = "";
  await morphList(list, items);

  const filter = need("#tag-filter");
  filter.hidden = currentTag === "";
  need("#tag-filter-name").textContent = `#${currentTag}`;
}

async function refreshAll(): Promise<void> {
  await Promise.all([refreshStats(), refreshNotes(), refreshQueue(refreshAll)]);
}

function setUpNoteForm(): void {
  const form = need("#note-form");
  if (!(form instanceof HTMLFormElement)) {
    throw new Error("нет формы #note-form");
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const submit = form.querySelector<HTMLButtonElement>(
      "button[type='submit']",
    );
    if (!submit) {
      return;
    }
    const data = new FormData(form);
    const input = {
      title: field(data, "title"),
      body: field(data, "body"),
      tags: parseTags(field(data, "tags")),
    };

    submit.disabled = true;
    clearError();
    api
      .createNote(input)
      .then((note) => {
        justAddedId = note.id;
        form.reset();
        return refreshNotes();
      })
      .catch(showError)
      .finally(() => {
        submit.disabled = false;
      });
  });
}

function setUpTokenForm(): void {
  const form = need("#token-form");
  if (!(form instanceof HTMLFormElement)) {
    throw new Error("нет формы #token-form");
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveToken(field(new FormData(form), "token"));
    form.reset();
    // Если токен не подойдёт, форма покажет ошибку, а не ту же подсказку.
    form.dataset.tried = "yes";
    refreshAll().then(unlockApp, showError);
  });
}

const resetFilter = need("#tag-filter-reset");
resetFilter.addEventListener("click", () => {
  filterByTag("");
});

setUpThemeToggle();
setUpNoteForm();
setUpTokenForm();
setUpReviewKeys();

// Задержка предотвращает мигание индикатора при быстрых запросах.
const loadingTimer = window.setTimeout(function () {
  showStatus("Загрузка…", "info", 0);
}, 500);
refreshAll()
  .then(clearStatus, showError)
  .finally(function () {
    window.clearTimeout(loadingTimer);
  });
