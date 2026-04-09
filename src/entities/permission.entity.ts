import { Entity, PrimaryKey, Property, Index } from "@mikro-orm/decorators/legacy";

export enum PermissionType {
  ENTRY = "ENTRY",
  ACTION = "ACTION",
}

/**
 * 权限点实体
 * 使用稳定的 permission code 作为鉴权主键
 */
@Entity()
export class Permission {
  @PrimaryKey()
  id!: number;

  // 权限代码，例如 system:user:create
  @Property({ unique: true, length: 100 })
  @Index()
  code!: string;

  // 权限名称，例如 新建用户
  @Property({ length: 50 })
  name!: string;

  // 模块代码，例如 system:user
  @Property({ length: 100 })
  moduleCode!: string;

  // 动作代码，例如 create / update / assign_role
  @Property({ length: 50 })
  actionCode!: string;

  // 权限类型：页面进入权限或操作权限
  @Property({ length: 20, default: PermissionType.ACTION })
  type: PermissionType = PermissionType.ACTION;

  // 权限描述
  @Property({ nullable: true, length: 200 })
  description?: string;

  // 排序号
  @Property({ default: 0 })
  sort: number = 0;

  // 是否启用
  @Property({ default: true })
  isEnabled: boolean = true;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date(), onCreate: () => new Date() })
  updatedAt: Date = new Date();
}
