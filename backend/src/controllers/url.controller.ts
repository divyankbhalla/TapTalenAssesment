import { Request, Response } from "express";
import {
    createUrl,
    getUserUrls,
    updateUrl,
    deleteUrl,
    getUrlForRedirect
} from "../services/url.service";

export const create = async (
    req: Request,
    res: Response
) => {
    try {
        const {
            originalUrl,
            expiresInHours = 6,
        } = req.body;

        if (!originalUrl) {
            return res.status(400).json({
                message: "originalUrl is required",
            });
        }

        const expires = Number(expiresInHours);

        if (!Number.isFinite(expires)) {
            return res.status(400).json({
                message: "expiresInHours must be a number",
            });
        }

        const url = await createUrl(
            req.user!.userId,
            originalUrl,
            expires
        );

        return res.status(201).json({
            url,
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes("Expiration")
        ) {
            return res.status(400).json({
                message: error.message,
            });
        }

        console.error(error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const getAll = async (
    req: Request,
    res: Response
) => {
    try {
        const urls = await getUserUrls(
            req.user!.userId
        );

        return res.status(200).json({
            urls,
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const update = async (
  req: Request,
  res: Response
) => {
    try {
        const { originalUrl, expiresInHours } = req.body;

        const expires =
        expiresInHours !== undefined
            ? Number(expiresInHours)
            : undefined;

        if (
            expires !== undefined &&
            !Number.isFinite(expires)
        ) {
            return res.status(400).json({
                message: "expiresInHours must be a number",
            });
        }

        const url = await updateUrl(
            req.user!.userId,
            String(req.params.id),
            {
                originalUrl,
                expiresInHours: expires,
            }
        );

        return res.status(200).json({
            url,
        });
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "URL not found"
        ) {
            return res.status(404).json({
                message: error.message,
            });
        }

        if (
            error instanceof Error &&
            (
                error.message.includes("Expiration") ||
                error.message === "No fields to update"
            )
        ) {
            return res.status(400).json({
                message: error.message,
            });
        }

        console.error(error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const remove = async (
    req: Request,
    res: Response
) => {
    try {
        await deleteUrl(
            req.user!.userId,
            String(req.params.id)
        );

        return res.status(204).send();
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "URL not found"
        ) {
            return res.status(404).json({
                message: error.message,
            });
        }

        console.error(error);

        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const redirect = async (
    req: Request,
    res: Response
) => {
    try {
        const shortCode = String(
            req.params.shortCode
        );

        const url = await getUrlForRedirect(
            shortCode
        );

        return res.redirect(302, url.originalUrl);
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "URL not found"
        ) {
            return res.status(404).json({
                message: "Short URL not found",
            });
        }

        if (
            error instanceof Error &&
            error.message === "URL expired"
        ) {
            return res.status(410).json({
                message: "Short URL has expired",
            });
        }

        console.error(error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};