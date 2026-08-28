import { generateShortCode } from "./short-code";

const CHARACTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

describe("generateShortCode", () => {
  it("should generate a 4-character code", () => {
    const code = generateShortCode();

    expect(code).toHaveLength(4);
  });

  it("should only contain valid characters", () => {
    const code = generateShortCode();

    for (const character of code) {
      expect(CHARACTERS).toContain(character);
    }
  });

  it("should generate valid 4-character codes repeatedly", () => {
    for (let i = 0; i < 1000; i++) {
      const code = generateShortCode();

      expect(code).toHaveLength(4);

      for (const character of code) {
        expect(CHARACTERS).toContain(character);
      }
    }
  });

  it("should generate multiple different codes", () => {
    const codes = new Set<string>();

    for (let i = 0; i < 100; i++) {
      codes.add(generateShortCode());
    }

    expect(codes.size).toBeGreaterThan(1);
  });
});