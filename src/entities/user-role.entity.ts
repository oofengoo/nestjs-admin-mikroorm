import { defineEntity, type InferEntity, p } from "@mikro-orm/core";
import { RoleSchema } from "./role.entity";
import { UserSchema } from "./user.entity";

export const UserRoleSchema = defineEntity({
  name: "UserRole",
  properties: {
    id: p.integer().primary(),
    user: () => p.manyToOne(UserSchema),
    role: () => p.manyToOne(RoleSchema),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
  uniques: [{ properties: ["user", "role"] }],
});

export type IUserRole = InferEntity<typeof UserRoleSchema>;
export type UserRole = IUserRole;
