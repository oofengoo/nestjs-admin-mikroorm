import { Injectable } from "@nestjs/common";
import { EntityManager } from "@mikro-orm/mysql";
import { type Role, RoleSchema } from "@/entities/role.entity";
import { type User, UserSchema } from "@/entities/user.entity";
import { UserRoleSchema } from "@/entities/user-role.entity";
import { BusinessException } from "@/common/exceptions/business.exception";
import { UserRoleErrorCode } from "./user-role.result";

@Injectable()
export class UserRoleService {
  constructor(private readonly em: EntityManager) {}

  async assignRoles(userId: number, roleIds: number[]): Promise<void> {
    const user = await this.em.findOne(UserSchema, { id: userId });
    if (!user) {
      throw new BusinessException("User not found", UserRoleErrorCode.USER_NOT_FOUND, {
        userId,
      });
    }

    for (const roleId of roleIds) {
      const role = await this.em.findOne(RoleSchema, { id: roleId });
      if (!role) {
        throw new BusinessException("Role not found", UserRoleErrorCode.ROLE_NOT_FOUND, {
          roleId,
        });
      }
    }

    const existingUserRoles = await this.em.find(UserRoleSchema, {
      user: userId,
      role: { $in: roleIds },
    });

    const existingRoleIds = new Set(existingUserRoles.map((item) => item.role.id));

    for (const roleId of roleIds) {
      if (!existingRoleIds.has(roleId)) {
        const userRole = this.em.create(UserRoleSchema, {
          user: this.em.getReference(UserSchema, userId),
          role: this.em.getReference(RoleSchema, roleId),
        });
        this.em.persist(userRole);
      }
    }

    await this.em.flush();
  }

  async removeRoles(userId: number, roleIds: number[]): Promise<void> {
    const user = await this.em.findOne(UserSchema, { id: userId });
    if (!user) {
      throw new BusinessException("User not found", UserRoleErrorCode.USER_NOT_FOUND, {
        userId,
      });
    }

    const userRoles = await this.em.find(UserRoleSchema, {
      user: userId,
      role: { $in: roleIds },
    });

    if (userRoles.length > 0) {
      await this.em.remove(userRoles).flush();
    }
  }

  async getUserRoles(userId: number): Promise<Role[]> {
    const user = await this.em.findOne(UserSchema, { id: userId });
    if (!user) {
      throw new BusinessException("User not found", UserRoleErrorCode.USER_NOT_FOUND, {
        userId,
      });
    }

    const userRoles = await this.em.find(
      UserRoleSchema,
      { user: userId },
      {
        populate: ["role"],
      }
    );

    return userRoles.map((item) => item.role);
  }

  async getRoleUsers(roleId: number): Promise<User[]> {
    const role = await this.em.findOne(RoleSchema, { id: roleId });
    if (!role) {
      throw new BusinessException("Role not found", UserRoleErrorCode.ROLE_NOT_FOUND, {
        roleId,
      });
    }

    const userRoles = await this.em.find(
      UserRoleSchema,
      { role: roleId },
      {
        populate: ["user"],
      }
    );

    return userRoles.map((item) => item.user);
  }
}
