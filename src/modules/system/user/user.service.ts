import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { User } from "@/entities/user.entity";
import { BusinessException } from "@/common/exceptions/business.exception";
import { CreateUserParams, QueryUserParams } from "./user.params";
import { UserListResult, UserErrorCode } from "./user.result";
import { toPage } from "@/utils/pagination";
import { extractFields } from "@/utils/mapper";
import { IPaginationRespData } from "@/common/interfaces/response.interface";

@Injectable()
export class UserService {
  constructor(private readonly em: EntityManager) {}

  /**
   * 创建用户
   */
  async create(param: CreateUserParams) {
    // 检查用户名是否已存在
    const existingUser = await this.em.findOne(User, { username: param.username });
    if (existingUser) {
      throw new BusinessException("用户名已存在", UserErrorCode.USERNAME_EXISTS, {
        username: param.username,
      });
    }

    // 检查邮箱是否已存在（如果提供了邮箱）
    if (param.email) {
      const existingEmail = await this.em.findOne(User, { email: param.email });
      if (existingEmail) {
        throw new BusinessException("邮箱已存在", UserErrorCode.EMAIL_EXISTS, {
          email: param.email,
        });
      }
    }

    // 创建用户实体
    const user = new User();
    user.username = param.username;
    user.password = param.password; // 密码将在实体的@BeforeCreate钩子中自动加密
    if (param.email) {
      user.email = param.email;
    }

    // 保存到数据库
    await this.em.persist(user).flush();
  }

  /**
   * 分页查询用户列表
   */
  async findAll(query: QueryUserParams): Promise<IPaginationRespData<UserListResult>> {
    const { username, email } = query;
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;

    const where = {
      ...(username && { username: { $like: `%${username}%` } }),
      ...(email && { email: { $like: `%${email}%` } }),
    };

    const [users, total] = await this.em.findAndCount(User, where, {
      limit: pageSize,
      offset: (pageIndex - 1) * pageSize,
      orderBy: { createdAt: "DESC" },
      fields: extractFields(UserListResult),
    });

    return toPage(users, {
      pageIndex,
      pageSize,
      total,
    });
  }

  async findById(id: number): Promise<UserListResult | null> {
    const user = await this.em.findOne(
      User,
      { id },
      {
        fields: extractFields(UserListResult),
      }
    );
    return user;
  }

  /**
   * 根据用户名查找用户
   * @param username 用户名
   * @returns 用户实体或null
   */
  async findByUsername(username: string): Promise<User | null> {
    return await this.em.findOne(User, { username });
  }

  /**
   * 验证用户密码
   * 委托给 User 实体的 validatePassword 方法
   * @param user 用户实体
   * @param password 明文密码
   * @returns 是否验证成功
   */
  async validatePassword(user: User, password: string): Promise<boolean> {
    return await user.validatePassword(password);
  }
}
