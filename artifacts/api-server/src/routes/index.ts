import { Router, type IRouter } from "express";
import healthRouter from "./health";
import casosRouter from "./casos";
import foroRouter from "./foro";
import chatRouter from "./chat";
import authRouter from "./auth";
import propuestasRouter from "./propuestas";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(propuestasRouter);
router.use(foroRouter);
router.use(casosRouter);
router.use(chatRouter);

export default router;
