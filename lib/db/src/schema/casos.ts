import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const casosTable = pgTable("casos", {
  id: serial("id").primaryKey(),
  titulo: text("titulo").notNull(),
  descripcion: text("descripcion").notNull(),
  categoria: text("categoria"),
  respuestaCorrecta: text("respuesta_correcta").notNull(),
  explicacion: text("explicacion").notNull(),
  baseLegal: text("base_legal").notNull(),
  consecuencia: text("consecuencia").notNull(),
  oculto: boolean("oculto").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCasoSchema = createInsertSchema(casosTable).omit({ id: true, createdAt: true });
export type InsertCaso = z.infer<typeof insertCasoSchema>;
export type Caso = typeof casosTable.$inferSelect;
