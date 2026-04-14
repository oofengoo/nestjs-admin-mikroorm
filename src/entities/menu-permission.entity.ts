import { defineEntity, type InferEntity, p } from "@mikro-orm/core";
import { MenuSchema } from "./menu.entity";
import { PermissionSchema } from "./permission.entity";

export const MenuPermissionSchema = defineEntity({
  name: "MenuPermission",
  properties: {
    id: p.integer().primary(),
    menu: () => p.manyToOne(MenuSchema),
    permission: () => p.manyToOne(PermissionSchema),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
  uniques: [{ properties: ["menu", "permission"] }],
});

export type IMenuPermission = InferEntity<typeof MenuPermissionSchema>;
export type MenuPermission = IMenuPermission;
