import { Request, Response } from "express";
import {
    registerUser,
    loginUser,
    getUserById,
} from "../services/auth.service";

export const register = async (
    req: Request,
    res: Response
) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters",
            });
        }

        const result = await registerUser(email, password);

        return res.status(201).json(result);
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "User already exists"
        ) {
            return res.status(409).json({
                message: error.message,
            });
        }

        console.error(error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const login = async (
    req: Request,
    res: Response
) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }

        const result = await loginUser(email, password);

        return res.status(200).json(result);
    } catch (error) {
        if (
            error instanceof Error &&
            error.message === "Invalid email or password"
        ) {
            return res.status(401).json({
                message: error.message,
            });
        }

        console.error(error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};

export const me = async (
    req: Request,
    res: Response
) => {
    try {
        const user = await getUserById(req.user!.userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        return res.status(200).json({
            user,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Internal server error",
        });
    }
};