import { Controller, Get, Post, Body, Query } from "@nestjs/common";
import { UserRoleService } from "./user-role.service";
import {
  AssignRolesParams,
  RemoveRolesParams,
  GetUserRolesParams,
  GetRoleUsersParams,
} from "./user-role.params";
import { Role } from "@/entities/role.entity";
import { User } from "@/entities/user.entity";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { RequirePermission } from "@/common/decorators/require-permission.decorator";
import {
  ApiDataArrayResponse,
  ApiSuccessResponse,
} from "@/common/decorators/api-response.decorator";
import { RoleListResult } from "../role/role.result";
import { UserListResult } from "../user/user.result";

@ApiTags("System user-role - 用户角色")
@ApiBearerAuth("bearer")
@Controller("user-role")
export class UserRoleController {
  constructor(private readonly userRoleService: UserRoleService) {}

  /**
   * 为用户分配角色
   */
  @Post("assign-roles")
  @RequirePermission("system:user:assign_role")
  @ApiSuccessResponse("分配角色成功")
  async assignRoles(@Body() param: AssignRolesParams) {
    await this.userRoleService.assignRoles(param.userId, param.roleIds);
    return { success: true };
  }

  /**
   * 移除用户角色
   */
  @Post("remove-roles")
  @RequirePermission("system:user:assign_role")
  @ApiSuccessResponse("移除角色成功")
  async removeRoles(@Body() param: RemoveRolesParams) {
    await this.userRoleService.removeRoles(param.userId, param.roleIds);
    return { success: true };
  }

  /**
   * 获取用户角色列表
   */
  @Get("user-roles")
  @RequirePermission("system:user:view")
  @ApiDataArrayResponse(RoleListResult, "获取用户角色成功")
  async getUserRoles(@Query() query: GetUserRolesParams): Promise<Role[]> {
    return this.userRoleService.getUserRoles(query.userId);
  }

  /**
   * 获取角色下的用户列表
   */
  @Get("role-users")
  @RequirePermission("system:role:view")
  @ApiDataArrayResponse(UserListResult, "获取角色用户成功")
  async getRoleUsers(@Query() query: GetRoleUsersParams): Promise<User[]> {
    return this.userRoleService.getRoleUsers(query.roleId);
  }
}
