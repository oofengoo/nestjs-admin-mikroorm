import { NumberValidator } from "@/common/validators/validators.decorator";

/**
 * 为用户分配角色参数
 */
export class AssignRolesParams {
  /**
   * 用户ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  userId: number;

  /**
   * 角色ID列表
   * @example [1, 2, 3]
   */
  roleIds: number[];
}

/**
 * 移除用户角色参数
 */
export class RemoveRolesParams {
  /**
   * 用户ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  userId: number;

  /**
   * 角色ID列表
   * @example [1, 2]
   */
  roleIds: number[];
}

/**
 * 获取用户角色参数
 */
export class GetUserRolesParams {
  /**
   * 用户ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  userId: number;
}

/**
 * 获取角色用户参数
 */
export class GetRoleUsersParams {
  /**
   * 角色ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  roleId: number;
}
