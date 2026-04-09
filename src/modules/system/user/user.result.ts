/**
 * 用户模块错误码枚举
 */
export enum UserErrorCode {
  /** 成功 */
  SUCCESS = "Success",
  /** 用户名已存在 */
  USERNAME_EXISTS = "UsernameExists",
  /** 邮箱已存在 */
  EMAIL_EXISTS = "EmailExists",
  /** 用户不存在 */
  USER_NOT_FOUND = "UserNotFound",
}

/**
 * 用户列表响应
 */
export class UserListResult {
  /**
   * 用户ID
   * @example 1
   */
  id: number;

  /**
   * 用户名
   * @example "admin"
   */
  username: string;

  /**
   * 邮箱
   * @example "admin@example.com"
   */
  email?: string;
}

/**
 * 用户详情响应
 */
export class UserDetailResult {
  /**
   * 用户ID
   * @example 1
   */
  id: number;

  /**
   * 用户名
   * @example "admin"
   */
  username: string;

  /**
   * 邮箱
   * @example "admin@example.com"
   */
  email?: string;

  /**
   * 创建时间
   */
  createdAt: Date;

  /**
   * 更新时间
   */
  updatedAt: Date;
}

/**
 * 创建用户响应
 */
export class CreateUserResult {
  /**
   * 用户ID
   * @example 1
   */
  id: number;

  /**
   * 用户名
   * @example "admin"
   */
  username: string;

  /**
   * 邮箱
   * @example "admin@example.com"
   */
  email?: string;
}

/**
 * 更新用户响应
 */
export class UpdateUserResult {
  /**
   * 用户ID
   * @example 1
   */
  id: number;

  /**
   * 用户名
   * @example "admin"
   */
  username: string;

  /**
   * 邮箱
   * @example "admin@example.com"
   */
  email?: string;
}
