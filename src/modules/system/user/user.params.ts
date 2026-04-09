import { PaginationInfo } from "@/common/dto/paginationInfo.dto";
import { StringValidator, NumberValidator } from "@/common/validators/validators.decorator";
import { Transform } from "class-transformer";

/**
 * 创建用户参数
 */
export class CreateUserParams {
  /**
   * 用户名称
   * @example "join"
   */
  @StringValidator({
    required: true,
    maxLength: 50,
    message: "用户名不能为空",
  })
  username: string;

  /**
   * 用户密码
   * @example "123456"
   */
  @StringValidator({
    required: true,
    minLength: 6,
    maxLength: 15,
    message: "密码不能为空",
  })
  password: string;

  /**
   * 用户邮箱
   * @example "john@example.com"
   */
  @StringValidator({
    maxLength: 50,
  })
  email?: string;
}

/**
 * 更新用户参数
 */
export class UpdateUserParams extends CreateUserParams {
  /**
   * 用户ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;
}

/**
 * 查询用户参数
 */
export class QueryUserParams extends PaginationInfo {
  /**
   * 用户名模糊查询
   * @example "ad"
   */
  @StringValidator({
    maxLength: 50,
  })
  username?: string;

  /**
   * 邮箱模糊查询
   * @example "example.com"
   */
  @StringValidator({
    maxLength: 50,
  })
  email?: string;
}

/**
 * 获取用户详情参数
 */
export class GetUserDetailParams {
  /**
   * 用户ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;
}

/**
 * 删除用户参数
 */
export class DeleteUserParams {
  /**
   * 用户ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;
}

/**
 * 批量删除用户参数
 */
export class BatchDeleteUserParams {
  /**
   * 用户ID列表
   * @example [1, 2, 3]
   */
  @Transform(({ value }) => {
    if (typeof value === "string") {
      return value.split(",").map((id) => parseInt(id.trim(), 10));
    }
    return value;
  })
  ids: number[];
}
