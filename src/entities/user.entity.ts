import {
  Entity,
  PrimaryKey,
  Property,
  BeforeCreate,
  BeforeUpdate,
  OnInit,
} from "@mikro-orm/decorators/legacy";
import * as bcrypt from "bcrypt";

@Entity()
export class User {
  @PrimaryKey()
  id!: number;

  // 用户名称
  @Property()
  username!: string;

  // 密码
  @Property()
  password!: string;

  // 邮箱（可选）
  @Property({ nullable: true })
  email?: string;

  // 创建时间：默认为当前时间，仅在实体创建时设置
  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  // 更新时间：创建时默认为当前时间，每次更新时自动更新为当前时间
  @Property({ onUpdate: () => new Date(), onCreate: () => new Date() })
  updatedAt: Date = new Date();

  // 临时存储原始密码，用于判断是否需要重新加密
  private originalPassword?: string;

  /**
   * 创建前钩子：加密密码
   */
  @BeforeCreate()
  async hashPasswordBeforeCreate() {
    if (this.password) {
      this.password = await this.hashPassword(this.password);
    }
  }

  /**
   * 更新前钩子：如果密码发生变化则重新加密
   */
  @BeforeUpdate()
  async hashPasswordBeforeUpdate() {
    // 如果密码发生了变化且不是已加密的密码，则重新加密
    if (
      this.password &&
      this.password !== this.originalPassword &&
      !this.isPasswordHashed(this.password)
    ) {
      this.password = await this.hashPassword(this.password);
    }
  }

  // 实体初始化（加载）时，记录当前已存储的密码，供更新对比使用
  @OnInit()
  initOriginalPassword() {
    this.originalPassword = this.password;
  }

  /**
   * 加密密码
   * @param password 明文密码
   * @returns 加密后的密码
   */
  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
  }

  /**
   * 判断密码是否已经被加密
   * bcrypt加密后的密码通常以$2a$、$2b$或$2y$开头
   * @param password 密码字符串
   * @returns 是否已加密
   */
  private isPasswordHashed(password: string): boolean {
    return /^\$2[aby]\$/.test(password);
  }

  /**
   * 校验明文密码是否匹配当前用户的加密密码
   * @param plain 明文密码
   * @returns 是否匹配
   */
  async validatePassword(plain: string): Promise<boolean> {
    if (!this.password) return false;
    return await bcrypt.compare(plain, this.password);
  }
}
