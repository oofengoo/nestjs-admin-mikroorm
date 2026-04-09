import { MenuType } from "@/entities/menu.entity";
import { PermissionType } from "@/entities/permission.entity";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export enum MenuErrorCode {
  SUCCESS = "Success",
  CODE_EXISTS = "CodeExists",
  PATH_EXISTS = "PathExists",
  MENU_NOT_FOUND = "MenuNotFound",
  PARENT_NOT_FOUND = "ParentNotFound",
  HAS_CHILDREN = "HasChildren",
  INVALID_PERMISSION_CONFIG = "InvalidPermissionConfig",
  PERMISSION_CODE_EXISTS = "PermissionCodeExists",
}

export class MenuPermissionInfo {
  @ApiProperty({ description: "权限ID", example: 1 })
  id: number;

  @ApiProperty({ description: "权限编码", example: "system:user:view" })
  code: string;

  @ApiProperty({ description: "权限名称", example: "查看" })
  name: string;

  @ApiProperty({ description: "动作编码", example: "view" })
  actionCode: string;

  @ApiProperty({ enum: PermissionType, description: "权限类型", example: PermissionType.ENTRY })
  type: PermissionType;

  @ApiProperty({ description: "排序号", example: 0 })
  sort: number;

  @ApiPropertyOptional({ description: "权限描述", example: "查看菜单页面" })
  description?: string;
}

export class MenuTreeNode {
  @ApiProperty({ description: "菜单ID", example: 1 })
  id: number;

  @ApiProperty({ description: "菜单编码", example: "system:user" })
  code: string;

  @ApiProperty({ description: "菜单名称", example: "用户管理" })
  name: string;

  @ApiProperty({ description: "菜单路径", example: "/system/user" })
  path: string;

  @ApiPropertyOptional({ description: "父菜单ID", example: 10 })
  parentId?: number;

  @ApiProperty({ description: "排序号", example: 0 })
  sort: number;

  @ApiPropertyOptional({ description: "图标", example: "UserOutlined" })
  icon?: string;

  @ApiProperty({ enum: MenuType, description: "菜单类型", example: MenuType.MENU })
  type: MenuType;

  @ApiProperty({ description: "是否隐藏", example: false })
  hidden: boolean;

  @ApiProperty({ description: "是否启用", example: true })
  isEnabled: boolean;

  @ApiProperty({ description: "菜单权限定义", type: MenuPermissionInfo, isArray: true })
  permissions: MenuPermissionInfo[];

  @ApiProperty({ description: "子菜单", type: MenuTreeNode, isArray: true })
  children: MenuTreeNode[];
}
