import { Router, type IRouter } from "express";
import healthRouter from "./health";
import casosRouter from "./casos";

const router: IRouter = Router();

router.use(healthRouter);
router.use(casosRouter);

export default router;
