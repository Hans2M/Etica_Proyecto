import { Router, type IRouter } from "express";
import healthRouter from "./health";
import casosRouter from "./casos";
import foroRouter from "./foro";

const router: IRouter = Router();

router.use(healthRouter);
router.use(foroRouter);
router.use(casosRouter);

export default router;
