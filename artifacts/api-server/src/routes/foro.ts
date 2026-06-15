import { Router, type IRouter } from "express";
import { sql, eq, desc, and, isNull } from "drizzle-orm";
import { db, casosTable, comentariosTable, votosCasosTable } from "@workspace/db";
import {
  ListComentariosParams,
  CreateComentarioParams,
  CreateComentarioBody,
  GetVotosParams,
  SubmitVotoParams,
  SubmitVotoBody,
} from "@workspace/api-zod";
const router: IRouter = Router();

// GET /casos/polemicos
router.get("/casos/polemicos", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: casosTable.id,
      titulo: casosTable.titulo,
      categoria: casosTable.categoria,
      respuestaCorrecta: casosTable.respuestaCorrecta,
      totalComentarios: sql<number>`count(distinct ${comentariosTable.id})`,
      acuerdo: sql<number>`count(distinct case when ${votosCasosTable.tipo} = 'acuerdo' then ${votosCasosTable.id} end)`,
      desacuerdo: sql<number>`count(distinct case when ${votosCasosTable.tipo} = 'desacuerdo' then ${votosCasosTable.id} end)`,
    })
    .from(casosTable)
    .leftJoin(comentariosTable, eq(comentariosTable.casoId, casosTable.id))
    .leftJoin(votosCasosTable, eq(votosCasosTable.casoId, casosTable.id))
    .where(eq(casosTable.oculto, false))
    .groupBy(casosTable.id)
    .orderBy(desc(sql`count(distinct ${comentariosTable.id}) + count(distinct ${votosCasosTable.id})`))
    .limit(10);

  res.json(
    rows.map((r) => ({
      id: r.id,
      titulo: r.titulo,
      categoria: r.categoria,
      respuestaCorrecta: r.respuestaCorrecta,
      totalComentarios: Number(r.totalComentarios),
      acuerdo: Number(r.acuerdo),
      desacuerdo: Number(r.desacuerdo),
    })),
  );
});

// GET /casos/:id/comentarios — returns flat list with parentId for client-side nesting
router.get("/casos/:id/comentarios", async (req, res): Promise<void> => {
  const params = ListComentariosParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [caso] = await db
    .select({ id: casosTable.id })
    .from(casosTable)
    .where(eq(casosTable.id, params.data.id));

  if (!caso) {
    res.status(404).json({ error: "Caso no encontrado" });
    return;
  }

  const comentarios = await db
    .select()
    .from(comentariosTable)
    .where(eq(comentariosTable.casoId, params.data.id))
    .orderBy(comentariosTable.createdAt);

  res.json(comentarios);
});

// POST /casos/:id/comentarios
router.post("/casos/:id/comentarios", async (req, res): Promise<void> => {
  const params = CreateComentarioParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = CreateComentarioBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  if (!body.data.autor.trim() || !body.data.contenido.trim()) {
    res.status(400).json({ error: "Autor y contenido son obligatorios" });
    return;
  }

  const [caso] = await db
    .select({ id: casosTable.id })
    .from(casosTable)
    .where(eq(casosTable.id, params.data.id));

  if (!caso) {
    res.status(404).json({ error: "Caso no encontrado" });
    return;
  }

  const parentId = (body.data as { parentId?: number | null }).parentId ?? null;

  if (parentId !== null) {
    const [parent] = await db
      .select({ id: comentariosTable.id })
      .from(comentariosTable)
      .where(and(eq(comentariosTable.id, parentId), eq(comentariosTable.casoId, params.data.id)));
    if (!parent) {
      res.status(404).json({ error: "Comentario padre no encontrado" });
      return;
    }
  }

  const [comentario] = await db
    .insert(comentariosTable)
    .values({
      casoId: params.data.id,
      parentId,
      autor: body.data.autor.trim(),
      contenido: body.data.contenido.trim(),
    })
    .returning();

  res.status(201).json(comentario);
});

// GET /casos/:id/votos
router.get("/casos/:id/votos", async (req, res): Promise<void> => {
  const params = GetVotosParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [caso] = await db
    .select({ id: casosTable.id })
    .from(casosTable)
    .where(eq(casosTable.id, params.data.id));

  if (!caso) {
    res.status(404).json({ error: "Caso no encontrado" });
    return;
  }

  const result = await db
    .select({
      acuerdo: sql<number>`count(case when ${votosCasosTable.tipo} = 'acuerdo' then 1 end)`,
      desacuerdo: sql<number>`count(case when ${votosCasosTable.tipo} = 'desacuerdo' then 1 end)`,
      total: sql<number>`count(*)`,
    })
    .from(votosCasosTable)
    .where(eq(votosCasosTable.casoId, params.data.id));

  const row = result[0];
  res.json({
    casoId: params.data.id,
    acuerdo: Number(row.acuerdo),
    desacuerdo: Number(row.desacuerdo),
    total: Number(row.total),
  });
});

// POST /casos/:id/votos
router.post("/casos/:id/votos", async (req, res): Promise<void> => {
  const params = SubmitVotoParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = SubmitVotoBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [caso] = await db
    .select({ id: casosTable.id })
    .from(casosTable)
    .where(eq(casosTable.id, params.data.id));

  if (!caso) {
    res.status(404).json({ error: "Caso no encontrado" });
    return;
  }

  await db.insert(votosCasosTable).values({
    casoId: params.data.id,
    tipo: body.data.tipo,
  });

  const result = await db
    .select({
      acuerdo: sql<number>`count(case when ${votosCasosTable.tipo} = 'acuerdo' then 1 end)`,
      desacuerdo: sql<number>`count(case when ${votosCasosTable.tipo} = 'desacuerdo' then 1 end)`,
      total: sql<number>`count(*)`,
    })
    .from(votosCasosTable)
    .where(eq(votosCasosTable.casoId, params.data.id));

  const row = result[0];
  res.json({
    casoId: params.data.id,
    acuerdo: Number(row.acuerdo),
    desacuerdo: Number(row.desacuerdo),
    total: Number(row.total),
  });
});

export default router;
