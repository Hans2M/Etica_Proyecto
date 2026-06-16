import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usuariosTable } from "./usuarios";

export const propuestasCasosTable = pgTable("propuestas_casos", {
  id: serial("id").primaryKey(),
  autorId: integer("autor_id").references(() => usuariosTable.id).notNull(),
  titulo: text("titulo").notNull(),
  descripcion: text("descripcion").notNull(),
  categoria: text("categoria").notNull(),
  respuestaCorrecta: text("respuesta_correcta").notNull(),
  explicacion: text("explicacion").notNull(),
  baseLegal: text("base_legal").notNull(),
  consecuencia: text("consecuencia"),
  estado: text("estado").notNull().default("pendiente"),
  motivoRechazo: text("motivo_rechazo"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPropuestaSchema = createInsertSchema(propuestasCasosTable).omit({
  id: true,
  autorId: true,
  estado: true,
  motivoRechazo: true,
  createdAt: true,
});

export type InsertPropuesta = z.infer<typeof insertPropuestaSchema>;
export type PropuestaCaso = typeof propuestasCasosTable.$inferSelect;
