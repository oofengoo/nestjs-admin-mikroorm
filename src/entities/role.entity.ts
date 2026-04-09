import { Entity, PrimaryKey, Property, Index } from "@mikro-orm/decorators/legacy";

/**
 * 角色实体
 * 用于定义系统角色，代表一组菜单和按钮权限的集合
 */
@Entity()
export class Role {
  @PrimaryKey()
  id!: number;

  // 角色名称
  @Property({ length: 50 })
  name!: string;

  // 角色代码（唯一标识）
  @Property({ unique: true, length: 50 })
  @Index()
  code!: string;

  // 角色描述
  @Property({ nullable: true, length: 200 })
  description?: string;

  // 是否超级管理员
  @Property({ default: false })
  isSuperAdmin!: boolean;

  // 创建时间：默认为当前时间，仅在实体创建时设置
  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  // 更新时间：创建时默认为当前时间，每次更新时自动更新为当前时间
  @Property({ onUpdate: () => new Date(), onCreate: () => new Date() })
  updatedAt: Date = new Date();
}
