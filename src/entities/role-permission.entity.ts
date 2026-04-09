import { Entity, PrimaryKey, ManyToOne, Index, Property } from "@mikro-orm/decorators/legacy";
import { Role } from "./role.entity";
import { Permission } from "./permission.entity";

/**
 * 角色权限关联
 * 定义角色拥有的权限点
 */
@Entity()
@Index({ properties: ["role", "permission"], options: { unique: true } })
export class RolePermission {
  @PrimaryKey()
  id!: number;

  @ManyToOne(() => Role)
  role!: Role;

  @ManyToOne(() => Permission)
  permission!: Permission;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date(), onCreate: () => new Date() })
  updatedAt: Date = new Date();
}
