import { defineEntity, type InferEntity, p } from "@mikro-orm/core";
import { PermissionSchema } from "./permission.entity";
import { RoleSchema } from "./role.entity";

export const RolePermissionSchema = defineEntity({
  name: "RolePermission",
  properties: {
    id: p.integer().primary(),
    role: () => p.manyToOne(RoleSchema),
    permission: () => p.manyToOne(PermissionSchema),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
  uniques: [{ properties: ["role", "permission"] }],
});

export type IRolePermission = InferEntity<typeof RolePermissionSchema>;
export type RolePermission = IRolePermission;
