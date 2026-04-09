import { PaginationInfo } from "@/common/dto/paginationInfo.dto";
import { StringValidator, NumberValidator } from "@/common/validators/validators.decorator";
import { ArrayUnique, IsArray, IsInt, Matches, Min } from "class-validator";

export class CreateRoleParams {
  /**
   * 角色名称
   * @example "系统管理员"
   */
  @StringValidator({
    required: true,
    minLength: 2,
    maxLength: 50,
    message: "角色名称长度必须在2-50个字符之间",
  })
  name: string;

  /**
   * 角色编码
   * @example "admin"
   */
  @StringValidator({
    required: true,
    maxLength: 50,
  })
  @Matches(/^[a-z0-9_]+$/, {
    message: "角色代码必须为小写字母、数字和下划线组合",
  })
  code: string;

  /**
   * 角色描述
   * @example "拥有全部系统权限"
   */
  @StringValidator({
    maxLength: 200,
  })
  description?: string;

  /**
   * 是否为超级管理员
   * @example false
   */
  isSuperAdmin?: boolean;
}

export class UpdateRoleParams {
  /**
   * 角色ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;

  /**
   * 角色名称
   * @example "系统管理员"
   */
  @StringValidator({
    minLength: 2,
    maxLength: 50,
    message: "角色名称长度必须在2-50个字符之间",
  })
  name?: string;

  /**
   * 角色描述
   * @example "拥有全部系统权限"
   */
  @StringValidator({
    maxLength: 200,
  })
  description?: string;

  /**
   * 是否为超级管理员
   * @example false
   */
  isSuperAdmin?: boolean;
}

export class QueryRoleParams extends PaginationInfo {
  /**
   * 角色名称模糊查询
   * @example "管理"
   */
  @StringValidator({
    maxLength: 50,
  })
  name?: string;
}

export class GetRoleDetailParams {
  /**
   * 角色ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;
}

export class DeleteRoleParams {
  /**
   * 角色ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;
}

export class SetPermissionsParams {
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

  /**
   * 权限ID列表
   * @example [1, 2, 3]
   */
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  permissionIds: number[];
}

export class GetPermissionsParams {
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
