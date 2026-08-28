import {
  getExpiryDate,
  isExpired,
} from "./expiration";

describe("Expiration", () => {
    const now = new Date(
        "2026-08-28T10:00:00.000Z"
    );

    describe("getExpiryDate", () => {
        it("should default to 6 hours", () => {
            const result = getExpiryDate(
                undefined,
                now
            );

            expect(result.toISOString()).toBe(
                "2026-08-28T16:00:00.000Z"
            );
        });

        it("should support 1 hour", () => {
            const result = getExpiryDate(1, now);

            expect(result.toISOString()).toBe(
                "2026-08-28T11:00:00.000Z"
            );
        });

        it("should support 24 hours", () => {
            const result = getExpiryDate(24, now);

            expect(result.toISOString()).toBe(
                "2026-08-29T10:00:00.000Z"
            );
        });

        it("should reject expiry below 1 hour", () => {
            expect(() =>
                getExpiryDate(0, now)
            ).toThrow(
                "Expiry must be between 1 and 24 hours"
            );
        });

        it("should reject expiry above 24 hours", () => {
            expect(() =>
                getExpiryDate(25, now)
            ).toThrow(
                "Expiry must be between 1 and 24 hours"
            );
        });

        it("should reject fractional hours", () => {
            expect(() =>
                getExpiryDate(1.5, now)
            ).toThrow(
                "Expiry must be between 1 and 24 hours"
            );
        });
    });

    describe("isExpired", () => {
        it("should return false before expiration", () => {
            const expiresAt = new Date(
                "2026-08-28T16:00:00.000Z"
            );

            expect(
                isExpired(expiresAt, now)
            ).toBe(false);
        });

        it("should return true at expiration", () => {
            const expiresAt = new Date(
                "2026-08-28T10:00:00.000Z"
            );

            expect(
                isExpired(expiresAt, now)
            ).toBe(true);
        });

        it("should return true after expiration", () => {
            const expiresAt = new Date(
                "2026-08-28T09:00:00.000Z"
            );

            expect(
                isExpired(expiresAt, now)
            ).toBe(true);
        });
    });
});