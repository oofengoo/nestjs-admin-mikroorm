import { Entity, PrimaryKey, ManyToOne, Index, Property } from "@mikro-orm/decorators/legacy";
import { Menu } from "./menu.entity";
import { Permission } from "./permission.entity";

/**
 * 菜单权限关联
 * 定义某个菜单下可以配置哪些权限点
 */
@Entity()
@Index({ properties: ["menu", "permission"], options: { unique: true } })
export class MenuPermission {
  @PrimaryKey()
  id!: number;

  @ManyToOne(() => Menu)
  menu!: Menu;

  @ManyToOne(() => Permission)
  permission!: Permission;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date(), onCreate: () => new Date() })
  updatedAt: Date = new Date();
}
