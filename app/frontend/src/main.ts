import "./style.css";
import "./review.css";
import "./notes.css";
import { api, saveToken } from "./api";
import { dayWord, parseTags } from "./format";
import { noteItem } from "./notes";
import { refreshQueue, setUpReviewKeys } from "./review";
import { setUpThemeToggle } from "./theme";
import { clearStatus, field, need, showError } from "./ui";

// Тег, по которому сейчас отфильтрован список заметок ("" — без фильтра).
let currentTag = "";

// Заметка, которую только что добавили: её коротко подсвечиваем в списке.
let justAddedId = "";

// Поставить число в счётчик; если оно изменилось — коротко «подпрыгнуть».
function setStat(name: string, value: number): void {
  const number = need(`[data-stat='${name}'] strong`);
  const text = String(value);
  if (number.textContent !== text && number.textContent !== "…") {
    number.classList.remove("bump");
    void number.offsetWidth; // перезапуск анимации
    number.classList.add("bump");
  }
  number.textContent = text;
}

async function refreshStats(): Promise<void> {
  const stats = await api.stats();
  setStat("due_today", stats.due_today);
  setStat("due_week", stats.due_week);
  setStat("streak", stats.streak);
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
  const items: HTMLLIElement[] = [];
  for (const note of notes) {
    const item = noteItem(note, { refresh: refreshAll, filterByTag });
    if (note.id === justAddedId) {
      item.classList.add("just-added");
    }
    items.push(item);
  }
  need("#note-list").replaceChildren(...items);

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
    clearStatus();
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

// Вход по токену: сохраняем его в браузере и перечитываем данные.
function setUpTokenForm(): void {
  const form = need("#token-form");
  if (!(form instanceof HTMLFormElement)) {
    throw new Error("нет формы #token-form");
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveToken(field(new FormData(form), "token"));
    form.reset();
    form.hidden = true;
    clearStatus();
    refreshAll().catch(showError);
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

// Первая загрузка: карточки выезжают по очереди, потом анимация выключается.
document.body.classList.add("intro");

need("#status").textContent = "Загрузка…";
refreshAll()
  .then(clearStatus, showError)
  .finally(() => {
    setTimeout(() => {
      document.body.classList.remove("intro");
    }, 1500);
  });
