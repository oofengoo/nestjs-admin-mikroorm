import { StringValidator, NumberValidator } from "@/common/validators/validators.decorator";
import { MenuType } from "@/entities/menu.entity";
import { PermissionType } from "@/entities/permission.entity";
import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsEnum, IsOptional, Matches, ValidateNested } from "class-validator";

export class MenuPermissionDraftParams {
  /**
   * 动作代码
   * @example "view"
   */
  @StringValidator({
    required: true,
    maxLength: 50,
  })
  @Matches(/^[a-z0-9_]+$/, {
    message: "权限动作代码必须为小写字母、数字和下划线组合",
  })
  actionCode: string;

  /**
   * 权限名称
   * @example "查看"
   */
  @StringValidator({
    required: true,
    minLength: 2,
    maxLength: 50,
  })
  name: string;

  /**
   * 权限类型
   * @example "ENTRY"
   */
  @IsEnum(PermissionType, {
    message: "权限类型不合法",
  })
  @IsOptional()
  type?: PermissionType;

  /**
   * 权限描述
   * @example "允许进入用户管理页面"
   */
  @StringValidator({
    maxLength: 200,
  })
  description?: string;

  /**
   * 排序号
   * @example 0
   */
  @NumberValidator({
    min: 0,
    isInt: true,
  })
  sort?: number;
}

export class CreateMenuParams {
  /**
   * 菜单名称
   * @example "用户管理"
   */
  @StringValidator({
    required: true,
    minLength: 2,
    maxLength: 50,
    message: "菜单名称长度必须在2-50个字符之间",
  })
  name: string;

  /**
   * 菜单编码
   * @example "system:user"
   */
  @StringValidator({
    required: true,
    maxLength: 100,
  })
  @Matches(/^[a-z0-9:_]+$/, {
    message: "菜单编码必须为小写字母、数字、冒号和下划线组合",
  })
  code: string;

  /**
   * 菜单路径
   * @example "/system/user"
   */
  @StringValidator({
    required: true,
    minLength: 1,
    maxLength: 200,
    message: "菜单路径必须以斜杠开头",
  })
  path: string;

  /**
   * 父菜单ID
   * @example 10
   */
  @NumberValidator({
    min: 1,
    isInt: true,
  })
  parentId?: number;

  /**
   * 排序号
   * @example 0
   */
  @NumberValidator({
    min: 0,
    isInt: true,
  })
  sort?: number;

  /**
   * 菜单图标
   * @example "UserOutlined"
   */
  @StringValidator({
    maxLength: 50,
  })
  icon?: string;

  /**
   * 菜单类型
   * @example "MENU"
   */
  @IsEnum(MenuType, {
    message: "菜单类型不合法",
  })
  @IsOptional()
  type?: MenuType;

  /**
   * 是否隐藏
   * @example false
   */
  @IsBoolean()
  @IsOptional()
  hidden?: boolean;

  /**
   * 是否启用
   * @example true
   */
  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  /**
   * 菜单下可配置的权限动作
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuPermissionDraftParams)
  @IsOptional()
  permissions?: MenuPermissionDraftParams[];
}

export class UpdateMenuParams {
  /**
   * 菜单ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;

  /**
   * 菜单名称
   * @example "用户管理"
   */
  @StringValidator({
    minLength: 2,
    maxLength: 50,
    message: "菜单名称长度必须在2-50个字符之间",
  })
  name?: string;

  /**
   * 菜单编码
   * @example "system:user"
   */
  @StringValidator({
    maxLength: 100,
  })
  @Matches(/^[a-z0-9:_]+$/, {
    message: "菜单编码必须为小写字母、数字、冒号和下划线组合",
  })
  code?: string;

  /**
   * 菜单路径
   * @example "/system/user"
   */
  @StringValidator({
    minLength: 1,
    maxLength: 200,
    message: "菜单路径必须以斜杠开头",
  })
  path?: string;

  /**
   * 父菜单ID
   * @example 10
   */
  @NumberValidator({
    min: 1,
    isInt: true,
  })
  parentId?: number;

  /**
   * 排序号
   * @example 0
   */
  @NumberValidator({
    min: 0,
    isInt: true,
  })
  sort?: number;

  /**
   * 菜单图标
   * @example "UserOutlined"
   */
  @StringValidator({
    maxLength: 50,
  })
  icon?: string;

  /**
   * 菜单类型
   * @example "MENU"
   */
  @IsEnum(MenuType, {
    message: "菜单类型不合法",
  })
  @IsOptional()
  type?: MenuType;

  /**
   * 是否隐藏
   * @example false
   */
  @IsBoolean()
  @IsOptional()
  hidden?: boolean;

  /**
   * 是否启用
   * @example true
   */
  @IsBoolean()
  @IsOptional()
  isEnabled?: boolean;

  /**
   * 菜单下可配置的权限动作
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MenuPermissionDraftParams)
  @IsOptional()
  permissions?: MenuPermissionDraftParams[];
}

export class DeleteMenuParams {
  /**
   * 菜单ID
   * @example 1
   */
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;
}
