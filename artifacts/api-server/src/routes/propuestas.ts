import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { db, propuestasCasosTable, usuariosTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

const CATEGORIAS_VALIDAS = [
  "Ejercicio Profesional",
  "Ética Profesional",
  "Responsabilidad Técnica",
  "Confidencialidad",
  "Conflicto de Intereses",
  "Integridad Técnica",
  "Responsabilidad Profesional",
];

const RESPUESTAS_VALIDAS = ["legal", "ilegal", "depende"];

const TECH_KEYWORDS = [
  "software", "código", "sistema", "datos", "red", "computadora", "algoritmo",
  "base de datos", "ciberseguridad", "licencia", "privacidad", "contraseña",
  "aplicación", "programa", "desarrollo", "servidor", "nube", "inteligencia artificial",
  "automatización", "ingeniero", "ingeniería", "proyecto", "diseño", "construcción",
  "plano", "cálculo", "especificación", "norma", "contrato", "cliente", "empresa",
  "obra", "plataforma", "dispositivo", "firmware", "hardware", "protocolo",
  "seguridad", "vulnerabilidad", "encriptación", "autenticación", "api",
  "consultor", "tecnología", "informática", "sistemas", "programador", "developer",
  "arquitectura", "infraestructura", "base de datos", "sql", "python", "javascript",
  "red social", "aplicativo", "módulo", "despliegue", "producción", "testing",
  "pruebas", "certificación", "auditoría", "backup", "respaldo",
];

const ETHICS_KEYWORDS = [
  "ético", "falta", "conflicto", "confidencial", "secreto", "plagio", "fraude",
  "soborno", "corrupción", "engaño", "omisión", "responsabilidad", "negligencia",
  "ocultar", "falsificar", "copiar", "vender", "filtrar", "revelar", "incumplir",
  "violar", "incumplimiento", "ilegal", "irregular", "inadecuado", "sin autorización",
  "sin consentimiento", "sin informar", "sin permiso", "vulnerar", "abusar",
  "información sensible", "datos personales", "presión", "mentir", "omitir",
  "no reportar", "ocultar", "encubrir", "conflicto de interés", "intereses",
  "tercero", "beneficio", "perjuicio", "sanción", "incapacidad", "incompetencia",
];

function validarEtica(titulo: string, descripcion: string): { valido: boolean; motivo?: string } {
  const texto = `${titulo} ${descripcion}`.toLowerCase();

  if (descripcion.trim().length < 80) {
    return { valido: false, motivo: "La descripción debe ser más detallada (mínimo 80 caracteres)" };
  }

  const tieneTech = TECH_KEYWORDS.some((kw) => texto.includes(kw));
  if (!tieneTech) {
    return {
      valido: false,
      motivo: "El caso debe estar relacionado con ingeniería o tecnología (software, sistemas, proyectos de ingeniería, etc.)",
    };
  }

  const tieneEtica = ETHICS_KEYWORDS.some((kw) => texto.includes(kw));
  if (!tieneEtica) {
    return {
      valido: false,
      motivo: "El caso debe plantear un dilema ético claro (conflicto, responsabilidad, confidencialidad, integridad, etc.)",
    };
  }

  return { valido: true };
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.userId) {
    res.status(401).json({ error: "Debes iniciar sesión para realizar esta acción" });
    return;
  }
  next();
}

router.get("/propuestas", async (_req, res): Promise<void> => {
  const propuestas = await db
    .select({
      id: propuestasCasosTable.id,
      titulo: propuestasCasosTable.titulo,
      descripcion: propuestasCasosTable.descripcion,
      categoria: propuestasCasosTable.categoria,
      respuestaCorrecta: propuestasCasosTable.respuestaCorrecta,
      explicacion: propuestasCasosTable.explicacion,
      baseLegal: propuestasCasosTable.baseLegal,
      consecuencia: propuestasCasosTable.consecuencia,
      estado: propuestasCasosTable.estado,
      createdAt: propuestasCasosTable.createdAt,
      autorUsername: usuariosTable.username,
    })
    .from(propuestasCasosTable)
    .leftJoin(usuariosTable, eq(propuestasCasosTable.autorId, usuariosTable.id))
    .orderBy(desc(propuestasCasosTable.createdAt));

  res.json(propuestas);
});

router.get("/propuestas/mis-propuestas", requireAuth, async (req, res): Promise<void> => {
  const propuestas = await db
    .select()
    .from(propuestasCasosTable)
    .where(eq(propuestasCasosTable.autorId, req.session.userId!))
    .orderBy(desc(propuestasCasosTable.createdAt));

  res.json(propuestas);
});

router.post("/propuestas", requireAuth, async (req, res): Promise<void> => {
  const { titulo, descripcion, categoria, respuestaCorrecta, explicacion, baseLegal, consecuencia } =
    req.body as {
      titulo?: string;
      descripcion?: string;
      categoria?: string;
      respuestaCorrecta?: string;
      explicacion?: string;
      baseLegal?: string;
      consecuencia?: string;
    };

  if (!titulo?.trim() || !descripcion?.trim() || !categoria || !respuestaCorrecta || !explicacion?.trim() || !baseLegal?.trim()) {
    res.status(400).json({ error: "Todos los campos obligatorios deben estar completos" });
    return;
  }

  if (!CATEGORIAS_VALIDAS.includes(categoria)) {
    res.status(400).json({ error: "Categoría inválida" });
    return;
  }

  if (!RESPUESTAS_VALIDAS.includes(respuestaCorrecta)) {
    res.status(400).json({ error: "Respuesta correcta inválida" });
    return;
  }

  const filtro = validarEtica(titulo, descripcion);
  if (!filtro.valido) {
    res.status(422).json({ error: filtro.motivo });
    return;
  }

  const [propuesta] = await db
    .insert(propuestasCasosTable)
    .values({
      autorId: req.session.userId!,
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      categoria,
      respuestaCorrecta,
      explicacion: explicacion.trim(),
      baseLegal: baseLegal.trim(),
      consecuencia: consecuencia?.trim() ?? null,
    })
    .returning();

  res.status(201).json(propuesta);
});

export default router;
