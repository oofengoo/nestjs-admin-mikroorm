import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import type { Role } from "@/entities/role.entity";
import type { User } from "@/entities/user.entity";
import {
  ApiDataArrayResponse,
  ApiSuccessResponse,
} from "@/common/decorators/api-response.decorator";
import { RequirePermission } from "@/common/decorators/require-permission.decorator";
import { RoleListResult } from "../role/role.result";
import { UserListResult } from "../user/user.result";
import {
  AssignRolesParams,
  GetRoleUsersParams,
  GetUserRolesParams,
  RemoveRolesParams,
} from "./user-role.params";
import { UserRoleService } from "./user-role.service";

@ApiTags("System user-role")
@ApiBearerAuth("bearer")
@Controller("user-role")
export class UserRoleController {
  constructor(private readonly userRoleService: UserRoleService) {}

  @Post("assign-roles")
  @RequirePermission("system:user:assign_role")
  @ApiSuccessResponse("Assign roles succeeded")
  async assignRoles(@Body() param: AssignRolesParams) {
    await this.userRoleService.assignRoles(param.userId, param.roleIds);
    return { success: true };
  }

  @Post("remove-roles")
  @RequirePermission("system:user:assign_role")
  @ApiSuccessResponse("Remove roles succeeded")
  async removeRoles(@Body() param: RemoveRolesParams) {
    await this.userRoleService.removeRoles(param.userId, param.roleIds);
    return { success: true };
  }

  @Get("user-roles")
  @RequirePermission("system:user:view")
  @ApiDataArrayResponse(RoleListResult, "Get user roles succeeded")
  async getUserRoles(@Query() query: GetUserRolesParams): Promise<Role[]> {
    return this.userRoleService.getUserRoles(query.userId);
  }

  @Get("role-users")
  @RequirePermission("system:role:view")
  @ApiDataArrayResponse(UserListResult, "Get role users succeeded")
  async getRoleUsers(@Query() query: GetRoleUsersParams): Promise<User[]> {
    return this.userRoleService.getRoleUsers(query.roleId);
  }
}
