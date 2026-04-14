import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import * as bcrypt from "bcrypt";
import { type User, UserSchema } from "@/entities/user.entity";
import { BusinessException } from "@/common/exceptions/business.exception";
import { CreateUserParams, QueryUserParams } from "./user.params";
import { UserListResult, UserErrorCode } from "./user.result";
import { toPage } from "@/utils/pagination";
import { extractFields } from "@/utils/mapper";
import { IPaginationRespData } from "@/common/interfaces/response.interface";

@Injectable()
export class UserService {
  constructor(private readonly em: EntityManager) {}

  async create(param: CreateUserParams) {
    const existingUser = await this.em.findOne(UserSchema, { username: param.username });
    if (existingUser) {
      throw new BusinessException("Username already exists", UserErrorCode.USERNAME_EXISTS, {
        username: param.username,
      });
    }

    if (param.email) {
      const existingEmail = await this.em.findOne(UserSchema, { email: param.email });
      if (existingEmail) {
        throw new BusinessException("Email already exists", UserErrorCode.EMAIL_EXISTS, {
          email: param.email,
        });
      }
    }

    const user = this.em.create(UserSchema, {
      username: param.username,
      password: param.password,
      ...(param.email ? { email: param.email } : {}),
    });

    await this.em.persist(user).flush();
  }

  async findAll(query: QueryUserParams): Promise<IPaginationRespData<UserListResult>> {
    const { username, email } = query;
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;

    const where = {
      ...(username && { username: { $like: `%${username}%` } }),
      ...(email && { email: { $like: `%${email}%` } }),
    };

    const [users, total] = await this.em.findAndCount(UserSchema, where, {
      limit: pageSize,
      offset: (pageIndex - 1) * pageSize,
      orderBy: { createdAt: "DESC" },
      fields: extractFields(UserListResult),
    });

    return toPage(
      users.map((user) => this.toUserListResult(user)),
      {
        pageIndex,
        pageSize,
        total,
      }
    );
  }

  async findById(id: number): Promise<UserListResult | null> {
    const user = await this.em.findOne(
      UserSchema,
      { id },
      {
        fields: extractFields(UserListResult),
      }
    );

    return user ? this.toUserListResult(user) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.em.findOne(UserSchema, { username });
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    if (!user.password) {
      return false;
    }

    return bcrypt.compare(password, user.password);
  }

  private toUserListResult(user: Pick<User, "id" | "username" | "email">): UserListResult {
    return {
      id: user.id,
      username: user.username,
      email: user.email ?? undefined,
    };
  }
}
