import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { type Menu, MenuSchema, MenuType } from "@/entities/menu.entity";
import { type MenuPermission, MenuPermissionSchema } from "@/entities/menu-permission.entity";
import { type Permission, PermissionSchema, PermissionType } from "@/entities/permission.entity";
import { RolePermissionSchema } from "@/entities/role-permission.entity";
import { BusinessException } from "@/common/exceptions/business.exception";
import { CreateMenuParams, MenuPermissionDraftParams, UpdateMenuParams } from "./menu.params";
import { MenuErrorCode, MenuPermissionInfo, MenuTreeNode } from "./menu.result";

@Injectable()
export class MenuService {
  constructor(private readonly em: EntityManager) {}

  async create(param: CreateMenuParams): Promise<void> {
    await this.ensureCodeAvailable(param.code);
    await this.ensurePathAvailable(param.path);
    await this.ensureParentExists(param.parentId);

    const menu = this.em.create(MenuSchema, {
      name: param.name,
      code: param.code,
      path: param.path,
      parentId: param.parentId,
      sort: param.sort ?? 0,
      icon: param.icon,
      type: param.type ?? MenuType.MENU,
      hidden: param.hidden ?? false,
      isEnabled: param.isEnabled ?? true,
    });

    await this.em.transactional(async (em) => {
      em.persist(menu);
      await em.flush();
      await this.syncMenuPermissions(em, menu, param.permissions);
    });
  }

  async findById(id: number): Promise<MenuTreeNode | null> {
    const menu = await this.em.findOne(MenuSchema, { id });
    if (!menu) {
      return null;
    }

    const relations = await this.em.find(
      MenuPermissionSchema,
      { menu: id },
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

    const permissions = relations
      .filter((relation) => relation.permission.isEnabled)
      .map((relation) => this.toPermissionInfo(relation.permission));

    return this.toMenuNode(menu, permissions);
  }

  async update(id: number, param: UpdateMenuParams): Promise<void> {
    const menu = await this.em.findOne(MenuSchema, { id });
    if (!menu) {
      throw new BusinessException("Menu not found", MenuErrorCode.MENU_NOT_FOUND, {
        id,
      });
    }

    const codeChanged = param.code !== undefined && param.code !== menu.code;
    const typeChanged = param.type !== undefined && param.type !== menu.type;

    if (codeChanged) {
      await this.ensureCodeAvailable(param.code!, menu.id);
      menu.code = param.code!;
    }

    if (param.path !== undefined && param.path !== menu.path) {
      await this.ensurePathAvailable(param.path, menu.id);
      menu.path = param.path;
    }

    if (param.name !== undefined) {
      menu.name = param.name;
    }

    if (param.parentId !== undefined) {
      await this.ensureParentExists(param.parentId, id);
      menu.parentId = param.parentId;
    }

    if (param.sort !== undefined) {
      menu.sort = param.sort;
    }

    if (param.icon !== undefined) {
      menu.icon = param.icon;
    }

    if (param.type !== undefined) {
      menu.type = param.type;
    }

    if (param.hidden !== undefined) {
      menu.hidden = param.hidden;
    }

    if (param.isEnabled !== undefined) {
      menu.isEnabled = param.isEnabled;
    }

    const shouldSyncPermissions = param.permissions !== undefined || codeChanged || typeChanged;

    await this.em.transactional(async (em) => {
      await em.flush();

      if (shouldSyncPermissions) {
        await this.syncMenuPermissions(em, menu, param.permissions);
      }
    });
  }

  async delete(id: number): Promise<void> {
    const menu = await this.em.findOne(MenuSchema, { id });
    if (!menu) {
      throw new BusinessException("Menu not found", MenuErrorCode.MENU_NOT_FOUND, {
        id,
      });
    }

    const childCount = await this.em.count(MenuSchema, { parentId: id });
    if (childCount > 0) {
      throw new BusinessException(
        "Menu has child menus and cannot be deleted",
        MenuErrorCode.HAS_CHILDREN,
        {
          id,
          childCount,
        }
      );
    }

    await this.em.transactional(async (em) => {
      const relations = await em.find(
        MenuPermissionSchema,
        { menu: id },
        { populate: ["permission"] }
      );

      for (const relation of relations) {
        await em.nativeDelete(RolePermissionSchema, { permission: relation.permission.id });
        em.remove(relation.permission);
        em.remove(relation);
      }

      em.remove(menu);
      await em.flush();
    });
  }

  async findAll(): Promise<MenuTreeNode[]> {
    const menus = await this.em.find(
      MenuSchema,
      {},
      {
        orderBy: { sort: "ASC", id: "ASC" },
      }
    );

    const relations = await this.em.find(
      MenuPermissionSchema,
      {},
      {
        populate: ["permission", "menu"],
        orderBy: {
          permission: {
            sort: "ASC",
            id: "ASC",
          },
        },
      }
    );

    return this.buildMenuTree(menus, this.buildPermissionMap(relations));
  }

  private async ensureCodeAvailable(code: string, excludeId?: number): Promise<void> {
    const existingMenu = await this.em.findOne(MenuSchema, { code });
    if (existingMenu && existingMenu.id !== excludeId) {
      throw new BusinessException("Menu code already exists", MenuErrorCode.CODE_EXISTS, {
        code,
      });
    }
  }

  private async ensurePathAvailable(path: string, excludeId?: number): Promise<void> {
    const existingMenu = await this.em.findOne(MenuSchema, { path });
    if (existingMenu && existingMenu.id !== excludeId) {
      throw new BusinessException("Menu path already exists", MenuErrorCode.PATH_EXISTS, {
        path,
      });
    }
  }

  private async ensureParentExists(parentId?: number, excludeId?: number): Promise<void> {
    if (parentId === undefined || parentId === null) {
      return;
    }

    if (excludeId !== undefined && parentId === excludeId) {
      throw new BusinessException(
        "Parent menu cannot be itself",
        MenuErrorCode.INVALID_PERMISSION_CONFIG,
        {
          parentId,
        }
      );
    }

    const parent = await this.em.findOne(MenuSchema, { id: parentId });
    if (!parent) {
      throw new BusinessException("Parent menu not found", MenuErrorCode.PARENT_NOT_FOUND, {
        parentId,
      });
    }
  }

  private normalizePermissionDrafts(
    menuType: MenuType,
    permissions: MenuPermissionDraftParams[] = []
  ): MenuPermissionDraftParams[] {
    const drafts = permissions.map((permission) => ({
      ...permission,
      type: permission.type ?? PermissionType.ACTION,
      sort: permission.sort ?? 0,
    }));

    if (menuType === MenuType.MENU && !drafts.some((item) => item.type === PermissionType.ENTRY)) {
      const viewPermission = drafts.find((item) => item.actionCode === "view");
      if (viewPermission) {
        viewPermission.type = PermissionType.ENTRY;
      } else {
        drafts.unshift({
          actionCode: "view",
          name: "View",
          type: PermissionType.ENTRY,
          sort: 0,
        });
      }
    }

    const actionCodeSet = new Set<string>();
    for (const permission of drafts) {
      if (actionCodeSet.has(permission.actionCode)) {
        throw new BusinessException(
          "Duplicate permission action codes are not allowed under the same menu",
          MenuErrorCode.INVALID_PERMISSION_CONFIG,
          {
            actionCode: permission.actionCode,
          }
        );
      }
      actionCodeSet.add(permission.actionCode);
    }

    return drafts.sort((left, right) => (left.sort ?? 0) - (right.sort ?? 0));
  }

  private async syncMenuPermissions(
    em: EntityManager,
    menu: Menu,
    drafts?: MenuPermissionDraftParams[]
  ): Promise<void> {
    const existingRelations = await em.find(
      MenuPermissionSchema,
      { menu: menu.id },
      { populate: ["permission"] }
    );

    const sourceDrafts =
      drafts ??
      existingRelations.map((relation) => ({
        actionCode: relation.permission.actionCode,
        name: relation.permission.name,
        type: relation.permission.type,
        description: relation.permission.description ?? undefined,
        sort: relation.permission.sort,
      }));

    const normalizedDrafts = this.normalizePermissionDrafts(menu.type, sourceDrafts);
    const existingByActionCode = new Map(
      existingRelations.map((relation) => [relation.permission.actionCode, relation])
    );
    const nextActionCodes = new Set(normalizedDrafts.map((permission) => permission.actionCode));

    for (const permission of normalizedDrafts) {
      const fullCode = this.buildPermissionCode(menu.code, permission.actionCode);
      const existingPermission = await em.findOne(PermissionSchema, { code: fullCode });
      const currentRelation = existingByActionCode.get(permission.actionCode);

      if (existingPermission && existingPermission.id !== currentRelation?.permission.id) {
        throw new BusinessException(
          "Permission code already exists",
          MenuErrorCode.PERMISSION_CODE_EXISTS,
          {
            code: fullCode,
          }
        );
      }
    }

    for (const relation of existingRelations) {
      if (!nextActionCodes.has(relation.permission.actionCode)) {
        await em.nativeDelete(RolePermissionSchema, { permission: relation.permission.id });
        em.remove(relation.permission);
        em.remove(relation);
      }
    }

    for (const permissionDraft of normalizedDrafts) {
      const relation = existingByActionCode.get(permissionDraft.actionCode);
      const code = this.buildPermissionCode(menu.code, permissionDraft.actionCode);

      if (relation) {
        relation.permission.code = code;
        relation.permission.moduleCode = menu.code;
        relation.permission.actionCode = permissionDraft.actionCode;
        relation.permission.name = permissionDraft.name;
        relation.permission.type = permissionDraft.type ?? PermissionType.ACTION;
        relation.permission.description = permissionDraft.description;
        relation.permission.sort = permissionDraft.sort ?? 0;
        relation.permission.isEnabled = true;
        continue;
      }

      const permission = em.create(PermissionSchema, {
        code,
        name: permissionDraft.name,
        moduleCode: menu.code,
        actionCode: permissionDraft.actionCode,
        type: permissionDraft.type ?? PermissionType.ACTION,
        description: permissionDraft.description,
        sort: permissionDraft.sort ?? 0,
      });

      const menuPermission = em.create(MenuPermissionSchema, {
        menu,
        permission,
      });

      em.persist(permission);
      em.persist(menuPermission);
    }

    await em.flush();
  }

  private buildPermissionCode(menuCode: string, actionCode: string): string {
    return `${menuCode}:${actionCode}`;
  }

  private buildPermissionMap(relations: MenuPermission[]): Map<number, MenuPermissionInfo[]> {
    const permissionMap = new Map<number, MenuPermissionInfo[]>();

    for (const relation of relations) {
      if (!relation.permission.isEnabled) {
        continue;
      }

      if (!permissionMap.has(relation.menu.id)) {
        permissionMap.set(relation.menu.id, []);
      }

      permissionMap.get(relation.menu.id)!.push(this.toPermissionInfo(relation.permission));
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
      nodeMap.set(menu.id, this.toMenuNode(menu, permissionMap.get(menu.id) ?? []));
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

  private toPermissionInfo(permission: Permission): MenuPermissionInfo {
    return {
      id: permission.id,
      code: permission.code,
      name: permission.name,
      actionCode: permission.actionCode,
      type: permission.type,
      sort: permission.sort,
      description: permission.description ?? undefined,
    };
  }

  private toMenuNode(menu: Menu, permissions: MenuPermissionInfo[]): MenuTreeNode {
    return {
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
      permissions,
      children: [],
    };
  }
}
