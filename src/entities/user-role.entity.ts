import { Entity, PrimaryKey, ManyToOne, Index, Property } from "@mikro-orm/decorators/legacy";
import { User } from "./user.entity";
import { Role } from "./role.entity";

/**
 * 用户角色关联实体
 * 用于定义用户与角色的多对多关系
 * 一个用户可以拥有多个角色，一个角色可以分配给多个用户
 */
@Entity()
@Index({ properties: ["user", "role"], options: { unique: true } })
export class UserRole {
  @PrimaryKey()
  id!: number;

  // 用户（多对一关系）
  @ManyToOne(() => User)
  user!: User;

  // 角色（多对一关系）
  @ManyToOne(() => Role)
  role!: Role;

  // 创建时间：默认为当前时间，仅在实体创建时设置
  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  // 更新时间：创建时默认为当前时间，每次更新时自动更新为当前时间
  @Property({ onUpdate: () => new Date(), onCreate: () => new Date() })
  updatedAt: Date = new Date();
}
