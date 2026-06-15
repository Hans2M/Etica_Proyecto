import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { casosTable } from "./casos";

export const comentariosTable = pgTable("comentarios", {
  id: serial("id").primaryKey(),
  casoId: integer("caso_id").notNull().references(() => casosTable.id, { onDelete: "cascade" }),
  parentId: integer("parent_id"),
  autor: text("autor").notNull(),
  contenido: text("contenido").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const votosCasosTable = pgTable("votos_casos", {
  id: serial("id").primaryKey(),
  casoId: integer("caso_id").notNull().references(() => casosTable.id, { onDelete: "cascade" }),
  tipo: text("tipo").notNull(), // "acuerdo" | "desacuerdo"
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertComentarioSchema = createInsertSchema(comentariosTable).omit({ id: true, createdAt: true });
export type InsertComentario = z.infer<typeof insertComentarioSchema>;
export type Comentario = typeof comentariosTable.$inferSelect;

export const insertVotoSchema = createInsertSchema(votosCasosTable).omit({ id: true, createdAt: true });
export type InsertVoto = z.infer<typeof insertVotoSchema>;
export type VotoCaso = typeof votosCasosTable.$inferSelect;
