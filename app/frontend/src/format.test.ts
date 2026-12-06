import { describe, expect, it } from "vitest";
import { dayWord, formatDay, parseTags } from "./format";

describe("parseTags", () => {
  it("разбивает по запятой, обрезает пробелы и выкидывает пустые", () => {
    expect(parseTags("a, b ,, c ")).toEqual(["a", "b", "c"]);
  });

  it("на пустой строке возвращает пустой список", () => {
    expect(parseTags("   ")).toEqual([]);
  });
});

describe("dayWord", () => {
  it("подбирает окончание к числу дней", () => {
    expect(dayWord(1)).toBe("день");
    expect(dayWord(3)).toBe("дня");
    expect(dayWord(5)).toBe("дней");
    expect(dayWord(11)).toBe("дней");
    expect(dayWord(21)).toBe("день");
    expect(dayWord(0)).toBe("дней");
  });
});

describe("formatDay", () => {
  it("превращает дату API в «7 декабря»", () => {
    expect(formatDay("2026-12-07")).toBe("7 декабря");
  });

  it("непонятную строку возвращает как есть", () => {
    expect(formatDay("завтра")).toBe("завтра");
  });
});
