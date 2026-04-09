import { Entity, PrimaryKey, Property, Index } from "@mikro-orm/decorators/legacy";

export enum MenuType {
  CATALOG = "CATALOG",
  MENU = "MENU",
}

/**
 * 菜单实体
 * 用于定义系统的页面或功能模块（如"用户管理"、"角色管理"）
 */
@Entity()
export class Menu {
  @PrimaryKey()
  id!: number;

  // 菜单名称
  @Property({ length: 50 })
  name!: string;

  // 菜单业务编码，如 system:user
  @Property({ unique: true, length: 100 })
  @Index()
  code!: string;

  // 菜单路径，如 /user, /system/role
  @Property({ unique: true, length: 200 })
  @Index()
  path!: string;

  // 父菜单 ID（支持菜单层级结构）
  @Property({ nullable: true })
  parentId?: number;

  // 排序号
  @Property({ default: 0 })
  sort!: number;

  // 图标
  @Property({ nullable: true, length: 50 })
  icon?: string;

  // 菜单类型：目录或页面
  @Property({ length: 20, default: MenuType.MENU })
  type: MenuType = MenuType.MENU;

  // 是否隐藏
  @Property({ default: false })
  hidden: boolean = false;

  // 是否启用
  @Property({ default: true })
  isEnabled: boolean = true;

  // 创建时间：默认为当前时间，仅在实体创建时设置
  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  // 更新时间：创建时默认为当前时间，每次更新时自动更新为当前时间
  @Property({ onUpdate: () => new Date(), onCreate: () => new Date() })
  updatedAt: Date = new Date();
}
