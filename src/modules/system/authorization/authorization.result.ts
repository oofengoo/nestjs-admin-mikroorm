import { MenuTreeNode } from "../menu/menu.result";

export class UserAuthorizationResult {
  /**
   * 角色编码列表
   * @example ["admin"]
   */
  roleCodes: string[];

  /**
   * 权限编码列表
   * @example ["system:user:view", "system:user:create"]
   */
  permissionCodes: string[];

  /**
   * 当前用户可访问菜单树
   */
  menus: MenuTreeNode[];

  /**
   * 是否为超级管理员
   * @example false
   */
  isSuperAdmin: boolean;
}
