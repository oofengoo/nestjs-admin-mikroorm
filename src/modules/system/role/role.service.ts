import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { Role } from "@/entities/role.entity";
import { UserRole } from "@/entities/user-role.entity";
import { Menu } from "@/entities/menu.entity";
import { Permission } from "@/entities/permission.entity";
import { MenuPermission } from "@/entities/menu-permission.entity";
import { RolePermission } from "@/entities/role-permission.entity";
import { BusinessException } from "@/common/exceptions/business.exception";
import {
  CreateRoleParams,
  QueryRoleParams,
  UpdateRoleParams,
  SetPermissionsParams,
} from "./role.params";
import {
  RoleListResult,
  RoleErrorCode,
  RolePermissionInfo,
  RolePermissionTreeNode,
} from "./role.result";
import { toPage } from "@/utils/pagination";
import { extractFields } from "@/utils/mapper";
import { IPaginationRespData } from "@/common/interfaces/response.interface";

@Injectable()
export class RoleService {
  constructor(private readonly em: EntityManager) {}

  async create(param: CreateRoleParams) {
    const existingRole = await this.em.findOne(Role, { code: param.code });
    if (existingRole) {
      throw new BusinessException("角色代码已存在", RoleErrorCode.CODE_EXISTS, {
        code: param.code,
      });
    }

    const role = new Role();
    role.name = param.name;
    role.code = param.code;
    if (param.description) {
      role.description = param.description;
    }
    if (param.isSuperAdmin !== undefined) {
      role.isSuperAdmin = param.isSuperAdmin;
    }

    await this.em.persist(role).flush();
  }

  async findAll(query: QueryRoleParams): Promise<IPaginationRespData<RoleListResult>> {
    const { name } = query;
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;

    const where = {
      ...(name && { name: { $like: `%${name}%` } }),
    };

    const [roles, total] = await this.em.findAndCount(Role, where, {
      limit: pageSize,
      offset: (pageIndex - 1) * pageSize,
      orderBy: { createdAt: "DESC" },
      fields: extractFields(RoleListResult),
    });

    return toPage(roles, {
      pageIndex,
      pageSize,
      total,
    });
  }

  async findById(id: number): Promise<RoleListResult | null> {
    return this.em.findOne(
      Role,
      { id },
      {
        fields: extractFields(RoleListResult),
      }
    );
  }

  async update(id: number, param: UpdateRoleParams) {
    const role = await this.em.findOne(Role, { id });
    if (!role) {
      throw new BusinessException("角色不存在", RoleErrorCode.ROLE_NOT_FOUND, {
        id,
      });
    }

    if (param.name !== undefined) {
      role.name = param.name;
    }
    if (param.description !== undefined) {
      role.description = param.description;
    }
    if (param.isSuperAdmin !== undefined) {
      role.isSuperAdmin = param.isSuperAdmin;
    }

    await this.em.flush();
  }

  async delete(id: number) {
    const role = await this.em.findOne(Role, { id });
    if (!role) {
      throw new BusinessException("角色不存在", RoleErrorCode.ROLE_NOT_FOUND, {
        id,
      });
    }

    const userRoleCount = await this.em.count(UserRole, { role: id });
    if (userRoleCount > 0) {
      throw new BusinessException("角色已分配给用户，无法删除", RoleErrorCode.ROLE_ASSIGNED, {
        id,
        userCount: userRoleCount,
      });
    }

    await this.em.transactional(async (em) => {
      await em.nativeDelete(RolePermission, { role: id });
      em.remove(role);
      await em.flush();
    });
  }

  async setPermissions(params: SetPermissionsParams) {
    const { roleId, permissionIds } = params;
    const role = await this.em.findOne(Role, { id: roleId });
    if (!role) {
      throw new BusinessException("角色不存在", RoleErrorCode.ROLE_NOT_FOUND, {
        id: roleId,
      });
    }

    const uniquePermissionIds = Array.from(new Set(permissionIds));
    if (uniquePermissionIds.length > 0) {
      const permissions = await this.em.find(Permission, { id: { $in: uniquePermissionIds } });
      if (permissions.length !== uniquePermissionIds.length) {
        throw new BusinessException("存在无效的权限ID", RoleErrorCode.PERMISSION_NOT_FOUND, {
          permissionIds: uniquePermissionIds,
        });
      }
    }

    await this.em.transactional(async (em) => {
      await em.nativeDelete(RolePermission, { role: roleId });

      for (const permissionId of uniquePermissionIds) {
        const rolePermission = new RolePermission();
        rolePermission.role = em.getReference(Role, roleId);
        rolePermission.permission = em.getReference(Permission, permissionId);
        em.persist(rolePermission);
      }

      await em.flush();
    });
  }

  async getPermissions(roleId: number): Promise<RolePermissionTreeNode[]> {
    const role = await this.em.findOne(Role, { id: roleId });
    if (!role) {
      throw new BusinessException("角色不存在", RoleErrorCode.ROLE_NOT_FOUND, {
        id: roleId,
      });
    }

    const rolePermissionRelations = role.isSuperAdmin
      ? []
      : await this.em.find(
          RolePermission,
          { role: roleId },
          {
            populate: ["permission"],
          }
        );

    const checkedPermissionIds = role.isSuperAdmin
      ? new Set((await this.em.find(Permission, {})).map((permission) => permission.id))
      : new Set(rolePermissionRelations.map((relation) => relation.permission.id));

    const menus = await this.em.find(
      Menu,
      {},
      {
        orderBy: { sort: "ASC", id: "ASC" },
      }
    );

    const menuPermissions = await this.em.find(
      MenuPermission,
      {},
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

    const permissionMap = new Map<number, RolePermissionInfo[]>();
    for (const relation of menuPermissions) {
      const permission = relation.permission;
      const permissionInfo: RolePermissionInfo = {
        id: permission.id,
        code: permission.code,
        name: permission.name,
        actionCode: permission.actionCode,
        type: permission.type,
        sort: permission.sort,
        description: permission.description,
        checked: checkedPermissionIds.has(permission.id),
      };

      if (!permissionMap.has(relation.menu.id)) {
        permissionMap.set(relation.menu.id, []);
      }
      permissionMap.get(relation.menu.id)!.push(permissionInfo);
    }

    const nodeMap = new Map<number, RolePermissionTreeNode>();
    const rootMenus: RolePermissionTreeNode[] = [];

    for (const menu of menus) {
      nodeMap.set(menu.id, {
        id: menu.id,
        code: menu.code,
        name: menu.name,
        path: menu.path,
        icon: menu.icon,
        sort: menu.sort,
        type: menu.type,
        hidden: menu.hidden,
        isEnabled: menu.isEnabled,
        children: [],
        permissions: permissionMap.get(menu.id) ?? [],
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
}
