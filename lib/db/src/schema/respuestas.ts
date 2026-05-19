import { pgTable, serial, integer, boolean, text, timestamp } from "drizzle-orm/pg-core";
import { casosTable } from "./casos";

export const respuestasUsuariosTable = pgTable("respuestas_usuarios", {
  id: serial("id").primaryKey(),
  casoId: integer("caso_id").notNull().references(() => casosTable.id),
  correcto: boolean("correcto").notNull(),
  categoria: text("categoria"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type RespuestaUsuario = typeof respuestasUsuariosTable.$inferSelect;
