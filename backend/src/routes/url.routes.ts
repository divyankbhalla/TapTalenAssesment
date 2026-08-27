import { Router } from "express";
import {
    create,
    getAll,
    update,
    remove,
} from "../controllers/url.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.post(
    "/",
    authenticate,
    create
);

router.get(
    "/",
    authenticate,
    getAll
);

router.patch(
    "/:id",
    authenticate,
    update
);

router.delete(
    "/:id",
    authenticate,
    remove
);

export default router;