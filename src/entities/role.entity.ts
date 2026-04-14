import { defineEntity, type InferEntity, p } from "@mikro-orm/core";

export const RoleSchema = defineEntity({
  name: "Role",
  properties: {
    id: p.integer().primary(),
    name: p.string().length(50),
    code: p.string().length(50).unique().index(),
    description: p.string().length(200).nullable(),
    isSuperAdmin: p.boolean().default(false),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
});

export type IRole = InferEntity<typeof RoleSchema>;
export type Role = IRole;
