import { Router, type IRouter } from "express";
import { sql, ilike, or, notInArray, isNotNull, eq, and } from "drizzle-orm";
import { db, casosTable, respuestasUsuariosTable } from "@workspace/db";
import {
  ListCasosQueryParams,
  GetCasoAleatorioQueryParams,
  GetCasoParams,
  SubmitRespuestaBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/casos", async (req, res): Promise<void> => {
  const parsed = ListCasosQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { categoria, buscar } = parsed.data;
  const noOculto = eq(casosTable.oculto, false);

  let casos;
  if (categoria && buscar) {
    casos = await db
      .select()
      .from(casosTable)
      .where(and(
        noOculto,
        ilike(casosTable.categoria, `%${categoria}%`),
        or(
          ilike(casosTable.titulo, `%${buscar}%`),
          ilike(casosTable.descripcion, `%${buscar}%`),
        ),
      ))
      .orderBy(casosTable.id);
  } else if (categoria) {
    casos = await db
      .select()
      .from(casosTable)
      .where(and(noOculto, ilike(casosTable.categoria, `%${categoria}%`)))
      .orderBy(casosTable.id);
  } else if (buscar) {
    casos = await db
      .select()
      .from(casosTable)
      .where(and(
        noOculto,
        or(
          ilike(casosTable.titulo, `%${buscar}%`),
          ilike(casosTable.descripcion, `%${buscar}%`),
        ),
      ))
      .orderBy(casosTable.id);
  } else {
    casos = await db.select().from(casosTable).where(noOculto).orderBy(casosTable.id);
  }

  res.json(casos);
});

router.get("/casos/aleatorio", async (req, res): Promise<void> => {
  const parsed = GetCasoAleatorioQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { excludeIds } = parsed.data;
  const excludedIdList = excludeIds
    ? excludeIds
        .split(",")
        .map((id) => parseInt(id.trim(), 10))
        .filter((id) => !isNaN(id))
    : [];

  let casos;
  if (excludedIdList.length > 0) {
    casos = await db
      .select()
      .from(casosTable)
      .where(notInArray(casosTable.id, excludedIdList))
      .orderBy(sql`RANDOM()`)
      .limit(1);
  } else {
    casos = await db
      .select()
      .from(casosTable)
      .orderBy(sql`RANDOM()`)
      .limit(1);
  }

  if (casos.length === 0) {
    res.status(404).json({ error: "No hay más casos disponibles" });
    return;
  }

  res.json(casos[0]);
});

router.get("/casos/categorias", async (_req, res): Promise<void> => {
  const result = await db
    .selectDistinct({ categoria: casosTable.categoria })
    .from(casosTable)
    .where(and(isNotNull(casosTable.categoria), eq(casosTable.oculto, false)))
    .orderBy(casosTable.categoria);

  const categorias = result
    .map((r) => r.categoria)
    .filter((c): c is string => c !== null && c !== undefined && c !== "");

  res.json(categorias);
});

router.get("/casos/stats", async (_req, res): Promise<void> => {
  const noOculto = eq(casosTable.oculto, false);

  const totalResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(casosTable)
    .where(noOculto);
  const total = Number(totalResult[0].count);

  const porCategoriaResult = await db
    .select({
      categoria: casosTable.categoria,
      cantidad: sql<number>`count(*)`,
    })
    .from(casosTable)
    .where(noOculto)
    .groupBy(casosTable.categoria)
    .orderBy(casosTable.categoria);

  const porRespuestaResult = await db
    .select({
      respuesta: casosTable.respuestaCorrecta,
      cantidad: sql<number>`count(*)`,
    })
    .from(casosTable)
    .where(noOculto)
    .groupBy(casosTable.respuestaCorrecta)
    .orderBy(casosTable.respuestaCorrecta);

  const aciertosPorCategoriaResult = await db
    .select({
      categoria: respuestasUsuariosTable.categoria,
      totalRespuestas: sql<number>`count(*)`,
      totalAciertos: sql<number>`count(case when ${respuestasUsuariosTable.correcto} = true then 1 end)`,
    })
    .from(respuestasUsuariosTable)
    .groupBy(respuestasUsuariosTable.categoria)
    .orderBy(respuestasUsuariosTable.categoria);

  res.json({
    total,
    porCategoria: porCategoriaResult.map((r) => ({
      categoria: r.categoria ?? "Sin categoría",
      cantidad: Number(r.cantidad),
    })),
    porRespuesta: porRespuestaResult.map((r) => ({
      respuesta: r.respuesta,
      cantidad: Number(r.cantidad),
    })),
    aciertosPorCategoria: aciertosPorCategoriaResult.map((r) => {
      const total = Number(r.totalRespuestas);
      const aciertos = Number(r.totalAciertos);
      return {
        categoria: r.categoria ?? "Sin categoría",
        totalRespuestas: total,
        totalAciertos: aciertos,
        porcentaje: total > 0 ? Math.round((aciertos / total) * 100) : 0,
      };
    }),
  });
});

router.get("/casos/:id", async (req, res): Promise<void> => {
  const params = GetCasoParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [caso] = await db
    .select()
    .from(casosTable)
    .where(sql`${casosTable.id} = ${params.data.id}`);

  if (!caso) {
    res.status(404).json({ error: "Caso no encontrado" });
    return;
  }

  res.json(caso);
});

router.post("/respuestas", async (req, res): Promise<void> => {
  const parsed = SubmitRespuestaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { casoId, respuesta } = parsed.data;

  const [caso] = await db
    .select()
    .from(casosTable)
    .where(sql`${casosTable.id} = ${casoId}`);

  if (!caso) {
    res.status(404).json({ error: "Caso no encontrado" });
    return;
  }

  const correcto = caso.respuestaCorrecta === respuesta;
  const puntos = correcto ? 10 : 0;

  await db.insert(respuestasUsuariosTable).values({
    casoId: caso.id,
    correcto,
    categoria: caso.categoria,
  });

  res.json({
    correcto,
    respuestaCorrecta: caso.respuestaCorrecta,
    explicacion: caso.explicacion,
    baseLegal: caso.baseLegal,
    consecuencia: caso.consecuencia,
    puntos,
  });
});

export default router;
