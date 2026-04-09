import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { User } from "@/entities/user.entity";
import { Role } from "@/entities/role.entity";
import { UserRole } from "@/entities/user-role.entity";
import { BusinessException } from "@/common/exceptions/business.exception";
import { UserRoleErrorCode } from "./user-role.result";

@Injectable()
export class UserRoleService {
  constructor(private readonly em: EntityManager) {}

  /**
   * 为用户分配角色（支持批量分配，幂等操作）
   * @param userId 用户ID
   * @param roleIds 角色ID列表
   */
  async assignRoles(userId: number, roleIds: number[]): Promise<void> {
    // 验证用户是否存在
    const user = await this.em.findOne(User, { id: userId });
    if (!user) {
      throw new BusinessException("用户不存在", UserRoleErrorCode.USER_NOT_FOUND, {
        userId,
      });
    }

    // 验证所有角色是否存在
    for (const roleId of roleIds) {
      const role = await this.em.findOne(Role, { id: roleId });
      if (!role) {
        throw new BusinessException("角色不存在", UserRoleErrorCode.ROLE_NOT_FOUND, {
          roleId,
        });
      }
    }

    // 查询用户已有的角色
    const existingUserRoles = await this.em.find(UserRole, {
      user: userId,
      role: { $in: roleIds },
    });

    // 构建已存在的角色ID集合
    const existingRoleIds = new Set(existingUserRoles.map((ur) => ur.role.id));

    // 只添加尚未分配的角色（幂等性）
    for (const roleId of roleIds) {
      if (!existingRoleIds.has(roleId)) {
        const userRole = new UserRole();
        userRole.user = this.em.getReference(User, userId);
        userRole.role = this.em.getReference(Role, roleId);
        this.em.persist(userRole);
      }
    }

    await this.em.flush();
  }

  /**
   * 移除用户角色（支持批量移除）
   * @param userId 用户ID
   * @param roleIds 角色ID列表
   */
  async removeRoles(userId: number, roleIds: number[]): Promise<void> {
    // 验证用户是否存在
    const user = await this.em.findOne(User, { id: userId });
    if (!user) {
      throw new BusinessException("用户不存在", UserRoleErrorCode.USER_NOT_FOUND, {
        userId,
      });
    }

    // 查询要删除的用户角色关联
    const userRoles = await this.em.find(UserRole, {
      user: userId,
      role: { $in: roleIds },
    });

    // 删除关联
    if (userRoles.length > 0) {
      await this.em.remove(userRoles).flush();
    }
  }

  /**
   * 查询用户的所有角色
   * @param userId 用户ID
   * @returns 角色列表
   */
  async getUserRoles(userId: number): Promise<Role[]> {
    // 验证用户是否存在
    const user = await this.em.findOne(User, { id: userId });
    if (!user) {
      throw new BusinessException("用户不存在", UserRoleErrorCode.USER_NOT_FOUND, {
        userId,
      });
    }

    // 查询用户角色关联
    const userRoles = await this.em.find(
      UserRole,
      { user: userId },
      {
        populate: ["role"],
      }
    );

    // 提取角色列表
    return userRoles.map((ur) => ur.role);
  }

  /**
   * 查询角色下的所有用户
   * @param roleId 角色ID
   * @returns 用户列表
   */
  async getRoleUsers(roleId: number): Promise<User[]> {
    // 验证角色是否存在
    const role = await this.em.findOne(Role, { id: roleId });
    if (!role) {
      throw new BusinessException("角色不存在", UserRoleErrorCode.ROLE_NOT_FOUND, {
        roleId,
      });
    }

    // 查询角色用户关联
    const userRoles = await this.em.find(
      UserRole,
      { role: roleId },
      {
        populate: ["user"],
      }
    );

    // 提取用户列表
    return userRoles.map((ur) => ur.user);
  }
}
