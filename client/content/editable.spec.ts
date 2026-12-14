import { describe, expect, it } from "vitest";
import { localize } from "./editable";

describe("localize", () => {
  it("uses the text in the page language", () => {
    expect(localize({ ru: "Привет", en: "Hello" }, "en")).toBe("Hello");
    expect(localize({ ru: "Привет", en: "Hello" }, "ru")).toBe("Привет");
  });

  it("shows the Russian text while the English one is missing", () => {
    expect(localize({ ru: "Привет", en: "" }, "en")).toBe("Привет");
    expect(localize({ ru: "Привет", en: "   " }, "en")).toBe("Привет");
    expect(localize({ ru: "Привет" }, "en")).toBe("Привет");
  });

  it("trims spaces left at the edges in the editor", () => {
    expect(localize({ ru: " Привет ", en: " Hello\n" }, "en")).toBe("Hello");
  });
});
