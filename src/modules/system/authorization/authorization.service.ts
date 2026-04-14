import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { type Menu, MenuSchema, MenuType } from "@/entities/menu.entity";
import { type MenuPermission, MenuPermissionSchema } from "@/entities/menu-permission.entity";
import { PermissionSchema, PermissionType } from "@/entities/permission.entity";
import { RolePermissionSchema } from "@/entities/role-permission.entity";
import { UserRoleSchema } from "@/entities/user-role.entity";
import { MenuPermissionInfo, MenuTreeNode } from "../menu/menu.result";
import { UserAuthorizationResult } from "./authorization.result";

@Injectable()
export class AuthorizationService {
  constructor(private readonly em: EntityManager) {}

  async hasPermissions(userId: number, permissionCodes: string[]): Promise<boolean> {
    const uniquePermissionCodes = Array.from(new Set(permissionCodes));
    if (uniquePermissionCodes.length === 0) {
      return true;
    }

    const isSuperAdmin = await this.checkSuperAdmin(userId);
    if (isSuperAdmin) {
      return true;
    }

    const placeholders = uniquePermissionCodes.map(() => "?").join(", ");
    const result = await this.em.getConnection().execute(
      `
      SELECT COUNT(DISTINCT p.code) as count
      FROM user_role ur
      INNER JOIN role_permission rp ON rp.role_id = ur.role_id
      INNER JOIN permission p ON p.id = rp.permission_id
      WHERE ur.user_id = ?
        AND p.is_enabled = true
        AND p.code IN (${placeholders})
      `,
      [userId, ...uniquePermissionCodes]
    );

    return Number(result[0]?.count ?? 0) === uniquePermissionCodes.length;
  }

  async getUserAuthorization(userId: number): Promise<UserAuthorizationResult> {
    const userRoles = await this.em.find(UserRoleSchema, { user: userId }, { populate: ["role"] });
    if (userRoles.length === 0) {
      return {
        roleCodes: [],
        permissionCodes: [],
        menus: [],
        isSuperAdmin: false,
      };
    }

    const roleCodes = Array.from(new Set(userRoles.map((userRole) => userRole.role.code)));
    const isSuperAdmin = userRoles.some((userRole) => userRole.role.isSuperAdmin);
    const permissionCodes = isSuperAdmin
      ? await this.getAllPermissionCodes()
      : await this.getRolePermissionCodes(userRoles.map((userRole) => userRole.role.id));

    const menus = await this.getAuthorizedMenus(new Set(permissionCodes), isSuperAdmin);

    return {
      roleCodes,
      permissionCodes,
      menus,
      isSuperAdmin,
    };
  }

  private async checkSuperAdmin(userId: number): Promise<boolean> {
    const result = await this.em.getConnection().execute(
      `
      SELECT COUNT(*) as count
      FROM user_role ur
      INNER JOIN role r ON r.id = ur.role_id
      WHERE ur.user_id = ?
        AND r.is_super_admin = true
      `,
      [userId]
    );

    return Number(result[0]?.count ?? 0) > 0;
  }

  private async getAllPermissionCodes(): Promise<string[]> {
    const permissions = await this.em.find(
      PermissionSchema,
      { isEnabled: true },
      {
        orderBy: { sort: "ASC", id: "ASC" },
      }
    );

    return permissions.map((permission) => permission.code);
  }

  private async getRolePermissionCodes(roleIds: number[]): Promise<string[]> {
    if (roleIds.length === 0) {
      return [];
    }

    const relations = await this.em.find(
      RolePermissionSchema,
      { role: { $in: roleIds } },
      {
        populate: ["permission"],
        orderBy: {
          permission: {
            sort: "ASC",
            id: "ASC",
          },
        },
      }
    );

    const permissionCodeMap = new Map<string, true>();
    for (const relation of relations) {
      if (relation.permission.isEnabled) {
        permissionCodeMap.set(relation.permission.code, true);
      }
    }

    return Array.from(permissionCodeMap.keys());
  }

  private async getAuthorizedMenus(
    permissionCodeSet: Set<string>,
    isSuperAdmin: boolean
  ): Promise<MenuTreeNode[]> {
    const menus = await this.em.find(
      MenuSchema,
      { isEnabled: true },
      {
        orderBy: { sort: "ASC", id: "ASC" },
      }
    );

    const relations = await this.em.find(
      MenuPermissionSchema,
      { permission: { isEnabled: true } },
      {
        populate: ["menu", "permission"],
        orderBy: {
          permission: {
            sort: "ASC",
            id: "ASC",
          },
        },
      }
    );

    const tree = this.buildMenuTree(menus, this.buildPermissionMap(relations));
    if (isSuperAdmin) {
      return tree;
    }

    return this.filterAuthorizedTree(tree, permissionCodeSet);
  }

  private buildPermissionMap(relations: MenuPermission[]): Map<number, MenuPermissionInfo[]> {
    const permissionMap = new Map<number, MenuPermissionInfo[]>();

    for (const relation of relations) {
      const permission = relation.permission;
      if (!permissionMap.has(relation.menu.id)) {
        permissionMap.set(relation.menu.id, []);
      }

      permissionMap.get(relation.menu.id)!.push({
        id: permission.id,
        code: permission.code,
        name: permission.name,
        actionCode: permission.actionCode,
        type: permission.type,
        sort: permission.sort,
        description: permission.description ?? undefined,
      });
    }

    return permissionMap;
  }

  private buildMenuTree(
    menus: Menu[],
    permissionMap: Map<number, MenuPermissionInfo[]>
  ): MenuTreeNode[] {
    const nodeMap = new Map<number, MenuTreeNode>();
    const rootMenus: MenuTreeNode[] = [];

    for (const menu of menus) {
      nodeMap.set(menu.id, {
        id: menu.id,
        code: menu.code,
        name: menu.name,
        path: menu.path,
        parentId: menu.parentId ?? undefined,
        sort: menu.sort,
        icon: menu.icon ?? undefined,
        type: menu.type,
        hidden: menu.hidden,
        isEnabled: menu.isEnabled,
        permissions: permissionMap.get(menu.id) ?? [],
        children: [],
      });
    }

    for (const menu of menus) {
      const node = nodeMap.get(menu.id)!;
      if (menu.parentId !== undefined && menu.parentId !== null && nodeMap.has(menu.parentId)) {
        nodeMap.get(menu.parentId)!.children.push(node);
      } else {
        rootMenus.push(node);
      }
    }

    return rootMenus;
  }

  private filterAuthorizedTree(
    nodes: MenuTreeNode[],
    permissionCodeSet: Set<string>
  ): MenuTreeNode[] {
    const result: MenuTreeNode[] = [];

    for (const node of nodes) {
      const children = this.filterAuthorizedTree(node.children, permissionCodeSet);
      const selfAccessible = this.canAccessMenu(node, permissionCodeSet);
      const visible =
        node.type === MenuType.CATALOG
          ? children.length > 0 || selfAccessible
          : selfAccessible || children.length > 0;

      if (!visible) {
        continue;
      }

      result.push({
        ...node,
        children,
      });
    }

    return result;
  }

  private canAccessMenu(node: MenuTreeNode, permissionCodeSet: Set<string>): boolean {
    const entryPermissions = node.permissions.filter(
      (permission) => permission.type === PermissionType.ENTRY
    );

    if (entryPermissions.length > 0) {
      return entryPermissions.some((permission) => permissionCodeSet.has(permission.code));
    }

    return node.permissions.some((permission) => permissionCodeSet.has(permission.code));
  }
}
