import { defineEntity, type InferEntity, p } from "@mikro-orm/core";

export enum PermissionType {
  ENTRY = "ENTRY",
  ACTION = "ACTION",
}

export const PermissionSchema = defineEntity({
  name: "Permission",
  properties: {
    id: p.integer().primary(),
    code: p.string().length(100).unique().index(),
    name: p.string().length(50),
    moduleCode: p.string().length(100),
    actionCode: p.string().length(50),
    type: p.enum(() => PermissionType).default(PermissionType.ACTION),
    description: p.string().length(200).nullable(),
    sort: p.integer().default(0),
    isEnabled: p.boolean().default(true),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
});

export type IPermission = InferEntity<typeof PermissionSchema>;
export type Permission = IPermission;
