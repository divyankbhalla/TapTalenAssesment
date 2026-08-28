const MIN_EXPIRY_HOURS = 1;
const MAX_EXPIRY_HOURS = 24;
const DEFAULT_EXPIRY_HOURS = 6;

export const getExpiryDate = (
    hours?: number,
    now: Date = new Date()
): Date => {
    const expiryHours = hours ?? DEFAULT_EXPIRY_HOURS;

    if (
        !Number.isInteger(expiryHours) ||
        expiryHours < MIN_EXPIRY_HOURS ||
        expiryHours > MAX_EXPIRY_HOURS
    ) {
        throw new Error(
            "Expiry must be between 1 and 24 hours"
        );
    }

    return new Date(
        now.getTime() + expiryHours * 60 * 60 * 1000
    );
};

export const isExpired = (
    expiresAt: Date,
    now: Date = new Date()
): boolean => {
    return expiresAt.getTime() <= now.getTime();
};