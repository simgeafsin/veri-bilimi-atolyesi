import { createInsertSchema } from "drizzle-zod";
import { index, integer, pgEnum, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";
import { usersTable } from "./auth";

export const bootcampStatusEnum = pgEnum("bootcamp_status", [
  "Başvuruldu",
  "Devam Ediyor",
  "Mezun",
]);

export const bootcampsTable = pgTable(
  "bootcamps",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    bootcampName: text("bootcamp_name").notNull(),
    company: text("company").notNull(),
    status: bootcampStatusEnum("status").notNull().default("Başvuruldu"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("bootcamps_user_id_idx").on(table.userId)],
);

export const insertBootcampSchema = createInsertSchema(bootcampsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertBootcamp = z.infer<typeof insertBootcampSchema>;
export type Bootcamp = typeof bootcampsTable.$inferSelect;
export type BootcampStatus = (typeof bootcampStatusEnum.enumValues)[number];
