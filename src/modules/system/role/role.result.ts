import { MenuType } from "@/entities/menu.entity";
import { PermissionType } from "@/entities/permission.entity";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export enum RoleErrorCode {
  SUCCESS = "Success",
  CODE_EXISTS = "CodeExists",
  ROLE_NOT_FOUND = "RoleNotFound",
  ROLE_ASSIGNED = "RoleAssigned",
  PERMISSION_NOT_FOUND = "PermissionNotFound",
}

export class RoleListResult {
  @ApiProperty({ description: "角色ID", example: 1 })
  id: number;

  @ApiProperty({ description: "角色名称", example: "系统管理员" })
  name: string;

  @ApiProperty({ description: "角色编码", example: "admin" })
  code: string;

  @ApiPropertyOptional({ description: "角色描述", example: "拥有全部系统权限" })
  description?: string;

  @ApiProperty({ description: "是否为超级管理员", example: false })
  isSuperAdmin: boolean;
}

export class RoleDetailResult {
  @ApiProperty({ description: "角色ID", example: 1 })
  id: number;

  @ApiProperty({ description: "角色名称", example: "系统管理员" })
  name: string;

  @ApiProperty({ description: "角色编码", example: "admin" })
  code: string;

  @ApiPropertyOptional({ description: "角色描述", example: "拥有全部系统权限" })
  description?: string;

  @ApiProperty({ description: "是否为超级管理员", example: false })
  isSuperAdmin: boolean;

  @ApiProperty({ description: "创建时间" })
  createdAt: Date;

  @ApiProperty({ description: "更新时间" })
  updatedAt: Date;
}

export class RolePermissionInfo {
  @ApiProperty({ description: "权限ID", example: 1 })
  id: number;

  @ApiProperty({ description: "权限编码", example: "system:user:create" })
  code: string;

  @ApiProperty({ description: "权限名称", example: "新建用户" })
  name: string;

  @ApiProperty({ description: "动作编码", example: "create" })
  actionCode: string;

  @ApiProperty({ enum: PermissionType, description: "权限类型", example: PermissionType.ACTION })
  type: PermissionType;

  @ApiProperty({ description: "排序号", example: 1 })
  sort: number;

  @ApiPropertyOptional({ description: "权限描述", example: "允许创建用户" })
  description?: string;

  @ApiProperty({ description: "当前角色是否拥有该权限", example: true })
  checked: boolean;
}

export class RolePermissionTreeNode {
  @ApiProperty({ description: "菜单ID", example: 1 })
  id: number;

  @ApiProperty({ description: "菜单编码", example: "system:user" })
  code: string;

  @ApiProperty({ description: "菜单名称", example: "用户管理" })
  name: string;

  @ApiProperty({ description: "菜单路径", example: "/system/user" })
  path: string;

  @ApiPropertyOptional({ description: "图标", example: "UserOutlined" })
  icon?: string;

  @ApiProperty({ description: "排序号", example: 0 })
  sort: number;

  @ApiProperty({ enum: MenuType, description: "菜单类型", example: MenuType.MENU })
  type: MenuType;

  @ApiProperty({ description: "是否隐藏", example: false })
  hidden: boolean;

  @ApiProperty({ description: "是否启用", example: true })
  isEnabled: boolean;

  @ApiProperty({ description: "子菜单", type: RolePermissionTreeNode, isArray: true })
  children: RolePermissionTreeNode[];

  @ApiProperty({ description: "当前菜单下的权限项", type: RolePermissionInfo, isArray: true })
  permissions: RolePermissionInfo[];
}
