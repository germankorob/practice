import { describe, expect, it } from "vitest";
import { parseTags } from "./format";

describe("parseTags", () => {
  it("разбивает по запятой, обрезает пробелы и выкидывает пустые", () => {
    expect(parseTags("a, b ,, c ")).toEqual(["a", "b", "c"]);
  });

  it("на пустой строке возвращает пустой список", () => {
    expect(parseTags("   ")).toEqual([]);
  });
});
