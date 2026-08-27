import { BloomFilter } from "./bloom-filter";

describe("BloomFilter", () => {
    it("should return false for a value that has not been added", () => {
        const filter = new BloomFilter();

        expect(filter.mightContain("aB7x")).toBe(false);
    });

    it("should return true for a value that was added", () => {
        const filter = new BloomFilter();

        filter.add("aB7x");

        expect(filter.mightContain("aB7x")).toBe(true);
    });

    it("should continue to recognize multiple inserted values", () => {
        const filter = new BloomFilter();

        const values = [
            "aB7x",
            "X9k2",
            "7PqL",
            "z12A",
        ];

        values.forEach((value) => {
            filter.add(value);
        });

        values.forEach((value) => {
            expect(filter.mightContain(value)).toBe(true);
        });
    });

    it("should not produce false negatives", () => {
        const filter = new BloomFilter();

        const values = Array.from(
            { length: 1000 },
            (_, index) => `code${index}`
        );

        values.forEach((value) => {
            filter.add(value);
        });

        values.forEach((value) => {
            expect(filter.mightContain(value)).toBe(true);
        });
    });
});