import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { Menu, MenuType } from "@/entities/menu.entity";
import { Permission, PermissionType } from "@/entities/permission.entity";
import { MenuPermission } from "@/entities/menu-permission.entity";
import { RolePermission } from "@/entities/role-permission.entity";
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

    const menu = new Menu();
    menu.name = param.name;
    menu.code = param.code;
    menu.path = param.path;
    menu.parentId = param.parentId;
    menu.sort = param.sort ?? 0;
    menu.icon = param.icon;
    menu.type = param.type ?? MenuType.MENU;
    menu.hidden = param.hidden ?? false;
    menu.isEnabled = param.isEnabled ?? true;

    await this.em.transactional(async (em) => {
      em.persist(menu);
      await em.flush();
      await this.syncMenuPermissions(em, menu, param.permissions);
    });
  }

  async findById(id: number): Promise<MenuTreeNode | null> {
    const menu = await this.em.findOne(Menu, { id });
    if (!menu) {
      return null;
    }

    const relations = await this.em.find(
      MenuPermission,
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
    const menu = await this.em.findOne(Menu, { id });
    if (!menu) {
      throw new BusinessException("菜单不存在", MenuErrorCode.MENU_NOT_FOUND, {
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
    const menu = await this.em.findOne(Menu, { id });
    if (!menu) {
      throw new BusinessException("菜单不存在", MenuErrorCode.MENU_NOT_FOUND, {
        id,
      });
    }

    const childCount = await this.em.count(Menu, { parentId: id });
    if (childCount > 0) {
      throw new BusinessException("该菜单存在子菜单，无法删除", MenuErrorCode.HAS_CHILDREN, {
        id,
        childCount,
      });
    }

    await this.em.transactional(async (em) => {
      const relations = await em.find(MenuPermission, { menu: id }, { populate: ["permission"] });

      for (const relation of relations) {
        await em.nativeDelete(RolePermission, { permission: relation.permission.id });
        em.remove(relation.permission);
        em.remove(relation);
      }

      em.remove(menu);
      await em.flush();
    });
  }

  async findAll(): Promise<MenuTreeNode[]> {
    const menus = await this.em.find(
      Menu,
      {},
      {
        orderBy: { sort: "ASC", id: "ASC" },
      }
    );

    const relations = await this.em.find(
      MenuPermission,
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
    const existingMenu = await this.em.findOne(Menu, { code });
    if (existingMenu && existingMenu.id !== excludeId) {
      throw new BusinessException("菜单编码已存在", MenuErrorCode.CODE_EXISTS, {
        code,
      });
    }
  }

  private async ensurePathAvailable(path: string, excludeId?: number): Promise<void> {
    const existingMenu = await this.em.findOne(Menu, { path });
    if (existingMenu && existingMenu.id !== excludeId) {
      throw new BusinessException("菜单路径已存在", MenuErrorCode.PATH_EXISTS, {
        path,
      });
    }
  }

  private async ensureParentExists(parentId?: number, excludeId?: number): Promise<void> {
    if (parentId === undefined || parentId === null) {
      return;
    }

    if (excludeId !== undefined && parentId === excludeId) {
      throw new BusinessException("父菜单不能是自己", MenuErrorCode.INVALID_PERMISSION_CONFIG, {
        parentId,
      });
    }

    const parent = await this.em.findOne(Menu, { id: parentId });
    if (!parent) {
      throw new BusinessException("父菜单不存在", MenuErrorCode.PARENT_NOT_FOUND, {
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
          name: "查看",
          type: PermissionType.ENTRY,
          sort: 0,
        });
      }
    }

    const actionCodeSet = new Set<string>();
    for (const permission of drafts) {
      if (actionCodeSet.has(permission.actionCode)) {
        throw new BusinessException(
          "同一个菜单下不能配置重复的权限动作代码",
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
      MenuPermission,
      { menu: menu.id },
      { populate: ["permission"] }
    );

    const sourceDrafts =
      drafts ??
      existingRelations.map((relation) => ({
        actionCode: relation.permission.actionCode,
        name: relation.permission.name,
        type: relation.permission.type,
        description: relation.permission.description,
        sort: relation.permission.sort,
      }));

    const normalizedDrafts = this.normalizePermissionDrafts(menu.type, sourceDrafts);
    const existingByActionCode = new Map(
      existingRelations.map((relation) => [relation.permission.actionCode, relation])
    );
    const nextActionCodes = new Set(normalizedDrafts.map((permission) => permission.actionCode));

    for (const permission of normalizedDrafts) {
      const fullCode = this.buildPermissionCode(menu.code, permission.actionCode);
      const existingPermission = await em.findOne(Permission, { code: fullCode });
      const currentRelation = existingByActionCode.get(permission.actionCode);

      if (existingPermission && existingPermission.id !== currentRelation?.permission.id) {
        throw new BusinessException("权限代码已存在", MenuErrorCode.PERMISSION_CODE_EXISTS, {
          code: fullCode,
        });
      }
    }

    for (const relation of existingRelations) {
      if (!nextActionCodes.has(relation.permission.actionCode)) {
        await em.nativeDelete(RolePermission, { permission: relation.permission.id });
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

      const permission = new Permission();
      permission.code = code;
      permission.name = permissionDraft.name;
      permission.moduleCode = menu.code;
      permission.actionCode = permissionDraft.actionCode;
      permission.type = permissionDraft.type ?? PermissionType.ACTION;
      permission.description = permissionDraft.description;
      permission.sort = permissionDraft.sort ?? 0;

      const menuPermission = new MenuPermission();
      menuPermission.menu = menu;
      menuPermission.permission = permission;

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
      description: permission.description,
    };
  }

  private toMenuNode(menu: Menu, permissions: MenuPermissionInfo[]): MenuTreeNode {
    return {
      id: menu.id,
      code: menu.code,
      name: menu.name,
      path: menu.path,
      parentId: menu.parentId,
      sort: menu.sort,
      icon: menu.icon,
      type: menu.type,
      hidden: menu.hidden,
      isEnabled: menu.isEnabled,
      permissions,
      children: [],
    };
  }
}
