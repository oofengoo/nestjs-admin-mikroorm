import { defineEntity, type InferEntity, p } from "@mikro-orm/core";

export enum MenuType {
  CATALOG = "CATALOG",
  MENU = "MENU",
}

export const MenuSchema = defineEntity({
  name: "Menu",
  properties: {
    id: p.integer().primary(),
    name: p.string().length(50),
    code: p.string().length(100).unique().index(),
    path: p.string().length(200).unique().index(),
    parentId: p.integer().nullable(),
    sort: p.integer().default(0),
    icon: p.string().length(50).nullable(),
    type: p.enum(() => MenuType).default(MenuType.MENU),
    hidden: p.boolean().default(false),
    isEnabled: p.boolean().default(true),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
});

export type IMenu = InferEntity<typeof MenuSchema>;
export type Menu = IMenu;
