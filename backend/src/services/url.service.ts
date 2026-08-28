import prisma from "../config/prisma";
import { bloomFilter } from "../config/bloom-filter";
import { generateShortCode } from "../utils/short-code";
import { getExpiryDate } from "../utils/expiration";
import { isExpired } from "../utils/expiration";

const MAX_ATTEMPTS = 10;

export const createUrl = async (
    userId: string,
    originalUrl: string,
    expiresInHours: number
) => {
    if (
        expiresInHours < 1 ||
        expiresInHours > 24
    ) {
        throw new Error(
            "Expiration must be between 1 and 24 hours"
        );
    }

    const expiresAt = getExpiryDate(expiresInHours);

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const shortCode = generateShortCode();

        // If Bloom filter says it might exist,
        // skip this candidate and generate another.
        if (bloomFilter.mightContain(shortCode)) {
            continue;
        }

        try {
            const url = await prisma.url.create({
                data: {
                originalUrl,
                shortCode,
                expiresAt,
                userId,
                },
            });

            // Only add the code after DB insertion succeeds.
            bloomFilter.add(shortCode);

            return url;
        } catch (error: any) {
            // PostgreSQL unique constraint violation.
            // Another concurrent request may have inserted
            // the same short code.
            if (error?.code === "P2002") {
                continue;
            }

            throw error;
        }
    }

    throw new Error(
        "Unable to allocate a unique short code"
    );
};

export const getUserUrls = async (userId: string) => {
    return prisma.url.findMany({
        where: {
            userId,
        },
        orderBy: {
            createdAt: "desc",
        },
    });
};

export const updateUrl = async (
    userId: string,
    urlId: string,
    data: {
        originalUrl?: string;
        expiresInHours?: number;
    }
) => {
    const existingUrl = await prisma.url.findFirst({
        where: {
            id: urlId,
            userId,
        },
    });

    if (!existingUrl) {
        throw new Error("URL not found");
    }

    const updateData: {
        originalUrl?: string;
        expiresAt?: Date;
    } = {};

    if (data.originalUrl !== undefined) {
        updateData.originalUrl = data.originalUrl;
    }

    if (data.expiresInHours !== undefined) {
        if (
            data.expiresInHours < 1 ||
            data.expiresInHours > 24
        ) {
        throw new Error(
            "Expiration must be between 1 and 24 hours"
        );
        }

        updateData.expiresAt = new Date(
        Date.now() +
            data.expiresInHours * 60 * 60 * 1000
        );
    }

    if (Object.keys(updateData).length === 0) {
        throw new Error("No fields to update");
    }

    return prisma.url.update({
        where: {
            id: urlId,
        },
        data: updateData,
    });
};

export const deleteUrl = async (
    userId: string,
    urlId: string
) => {
    const existingUrl = await prisma.url.findFirst({
        where: {
            id: urlId,
            userId,
        },
    });

    if (!existingUrl) {
        throw new Error("URL not found");
    }

    await prisma.url.delete({
        where: {
            id: urlId,
        },
    });
};

export const getUrlForRedirect = async (
    shortCode: string
) => {
    const url = await prisma.url.findUnique({
        where: {
            shortCode,
        },
    });

    if (!url) {
        throw new Error("URL not found");
    }

    if (url.expiresAt <= new Date()) {
        throw new Error("URL expired");
    }

    // if (isExpired(url.expiresAt)) {
    //     return res.status(410).json({
    //         message: "Short URL has expired",
    //     });
    // }

    const updatedUrl = await prisma.url.update({
        where: {
            id: url.id,
        },
        data: {
            clicks: {
                increment: 1,
            },
        },
    });

    return updatedUrl;
};