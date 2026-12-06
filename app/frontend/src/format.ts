// Чистые помощники без DOM — их удобно покрыть юнит-тестами.

// Разобрать строку тегов «через запятую» в список без пустых значений.
export function parseTags(input: string): string[] {
  return input
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

// «1 день», «3 дня», «5 дней» — правильное окончание для числа дней.
export function dayWord(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return "дней";
  }
  if (last === 1) {
    return "день";
  }
  if (last >= 2 && last <= 4) {
    return "дня";
  }
  return "дней";
}

const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

// Дата из API «2026-12-07» → «7 декабря».
export function formatDay(isoDate: string): string {
  const parts = isoDate.split("-");
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (Number.isNaN(month) || Number.isNaN(day) || month < 1 || month > 12) {
    return isoDate;
  }
  return `${String(day)} ${MONTHS[month - 1]}`;
}
