import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { type Menu, MenuSchema } from "@/entities/menu.entity";
import { MenuPermissionSchema } from "@/entities/menu-permission.entity";
import { type Permission, PermissionSchema } from "@/entities/permission.entity";
import { type Role, RoleSchema } from "@/entities/role.entity";
import { RolePermissionSchema } from "@/entities/role-permission.entity";
import { UserRoleSchema } from "@/entities/user-role.entity";
import { BusinessException } from "@/common/exceptions/business.exception";
import { IPaginationRespData } from "@/common/interfaces/response.interface";
import { extractFields } from "@/utils/mapper";
import { toPage } from "@/utils/pagination";
import {
  CreateRoleParams,
  QueryRoleParams,
  SetPermissionsParams,
  UpdateRoleParams,
} from "./role.params";
import {
  RoleErrorCode,
  RoleListResult,
  RolePermissionInfo,
  RolePermissionTreeNode,
} from "./role.result";

@Injectable()
export class RoleService {
  constructor(private readonly em: EntityManager) {}

  async create(param: CreateRoleParams) {
    const existingRole = await this.em.findOne(RoleSchema, { code: param.code });
    if (existingRole) {
      throw new BusinessException("Role code already exists", RoleErrorCode.CODE_EXISTS, {
        code: param.code,
      });
    }

    const role = this.em.create(RoleSchema, {
      name: param.name,
      code: param.code,
      ...(param.description ? { description: param.description } : {}),
      ...(param.isSuperAdmin !== undefined ? { isSuperAdmin: param.isSuperAdmin } : {}),
    });

    await this.em.persist(role).flush();
  }

  async findAll(query: QueryRoleParams): Promise<IPaginationRespData<RoleListResult>> {
    const { name } = query;
    const pageIndex = query.pageIndex ?? 1;
    const pageSize = query.pageSize ?? 10;

    const where = {
      ...(name && { name: { $like: `%${name}%` } }),
    };

    const [roles, total] = await this.em.findAndCount(RoleSchema, where, {
      limit: pageSize,
      offset: (pageIndex - 1) * pageSize,
      orderBy: { createdAt: "DESC" },
      fields: extractFields(RoleListResult),
    });

    return toPage(
      roles.map((role) => this.toRoleListResult(role)),
      {
        pageIndex,
        pageSize,
        total,
      }
    );
  }

  async findById(id: number): Promise<RoleListResult | null> {
    const role = await this.em.findOne(
      RoleSchema,
      { id },
      {
        fields: extractFields(RoleListResult),
      }
    );

    return role ? this.toRoleListResult(role) : null;
  }

  async update(id: number, param: UpdateRoleParams) {
    const role = await this.em.findOne(RoleSchema, { id });
    if (!role) {
      throw new BusinessException("Role not found", RoleErrorCode.ROLE_NOT_FOUND, {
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
    const role = await this.em.findOne(RoleSchema, { id });
    if (!role) {
      throw new BusinessException("Role not found", RoleErrorCode.ROLE_NOT_FOUND, {
        id,
      });
    }

    const userRoleCount = await this.em.count(UserRoleSchema, { role: id });
    if (userRoleCount > 0) {
      throw new BusinessException(
        "Role has assigned users and cannot be deleted",
        RoleErrorCode.ROLE_ASSIGNED,
        {
          id,
          userCount: userRoleCount,
        }
      );
    }

    await this.em.transactional(async (em) => {
      await em.nativeDelete(RolePermissionSchema, { role: id });
      em.remove(role);
      await em.flush();
    });
  }

  async setPermissions(params: SetPermissionsParams) {
    const { roleId, permissionIds } = params;
    const role = await this.em.findOne(RoleSchema, { id: roleId });
    if (!role) {
      throw new BusinessException("Role not found", RoleErrorCode.ROLE_NOT_FOUND, {
        id: roleId,
      });
    }

    const uniquePermissionIds = Array.from(new Set(permissionIds));
    if (uniquePermissionIds.length > 0) {
      const permissions = await this.em.find(PermissionSchema, {
        id: { $in: uniquePermissionIds },
      });
      if (permissions.length !== uniquePermissionIds.length) {
        throw new BusinessException(
          "Invalid permission ID detected",
          RoleErrorCode.PERMISSION_NOT_FOUND,
          {
            permissionIds: uniquePermissionIds,
          }
        );
      }
    }

    await this.em.transactional(async (em) => {
      await em.nativeDelete(RolePermissionSchema, { role: roleId });

      for (const permissionId of uniquePermissionIds) {
        const relation = em.create(RolePermissionSchema, {
          role: em.getReference(RoleSchema, roleId),
          permission: em.getReference(PermissionSchema, permissionId),
        });
        em.persist(relation);
      }

      await em.flush();
    });
  }

  async getPermissions(roleId: number): Promise<RolePermissionTreeNode[]> {
    const role = await this.em.findOne(RoleSchema, { id: roleId });
    if (!role) {
      throw new BusinessException("Role not found", RoleErrorCode.ROLE_NOT_FOUND, {
        id: roleId,
      });
    }

    const rolePermissionRelations = role.isSuperAdmin
      ? []
      : await this.em.find(
          RolePermissionSchema,
          { role: roleId },
          {
            populate: ["permission"],
          }
        );

    const checkedPermissionIds = role.isSuperAdmin
      ? new Set((await this.em.find(PermissionSchema, {})).map((permission) => permission.id))
      : new Set(rolePermissionRelations.map((relation) => relation.permission.id));

    const menus = await this.em.find(
      MenuSchema,
      {},
      {
        orderBy: { sort: "ASC", id: "ASC" },
      }
    );

    const menuPermissions = await this.em.find(
      MenuPermissionSchema,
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
        description: permission.description ?? undefined,
        checked: checkedPermissionIds.has(permission.id),
      };

      if (!permissionMap.has(relation.menu.id)) {
        permissionMap.set(relation.menu.id, []);
      }
      permissionMap.get(relation.menu.id)!.push(permissionInfo);
    }

    return this.buildPermissionTree(menus, permissionMap);
  }

  private buildPermissionTree(
    menus: Menu[],
    permissionMap: Map<number, RolePermissionInfo[]>
  ): RolePermissionTreeNode[] {
    const nodeMap = new Map<number, RolePermissionTreeNode>();
    const rootMenus: RolePermissionTreeNode[] = [];

    for (const menu of menus) {
      nodeMap.set(menu.id, {
        id: menu.id,
        code: menu.code,
        name: menu.name,
        path: menu.path,
        icon: menu.icon ?? undefined,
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

  private toRoleListResult(
    role: Pick<Role, "id" | "name" | "code" | "description" | "isSuperAdmin">
  ): RoleListResult {
    return {
      id: role.id,
      name: role.name,
      code: role.code,
      description: role.description ?? undefined,
      isSuperAdmin: role.isSuperAdmin,
    };
  }
}
