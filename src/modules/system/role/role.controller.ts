import { Controller, Get, Post, Body, Query } from "@nestjs/common";
import { RoleService } from "./role.service";
import {
  CreateRoleParams,
  UpdateRoleParams,
  DeleteRoleParams,
  SetPermissionsParams,
  QueryRoleParams,
  GetPermissionsParams,
  GetRoleDetailParams,
} from "./role.params";
import { RoleListResult, RolePermissionTreeNode } from "./role.result";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { IPaginationRespData } from "@/common/interfaces/response.interface";
import { RequirePermission } from "@/common/decorators/require-permission.decorator";
import {
  ApiDataArrayResponse,
  ApiDataResponse,
  ApiPageResponse,
  ApiSuccessResponse,
} from "@/common/decorators/api-response.decorator";

@ApiTags("System role - 角色")
@ApiBearerAuth("bearer")
@Controller("role")
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  /**
   * 创建角色
   */
  @Post("create")
  @RequirePermission("system:role:create")
  @ApiSuccessResponse("创建角色成功")
  async create(@Body() param: CreateRoleParams) {
    await this.roleService.create(param);
    return { success: true };
  }

  /**
   * 分页查询角色列表
   */
  @Get("list")
  @RequirePermission("system:role:view")
  @ApiPageResponse(RoleListResult)
  async findAll(@Query() query: QueryRoleParams): Promise<IPaginationRespData<RoleListResult>> {
    return this.roleService.findAll(query);
  }

  /**
   * 查询角色详情
   */
  @Get("detail")
  @RequirePermission("system:role:view")
  @ApiDataResponse(RoleListResult, "获取角色详情成功")
  async findById(@Query() query: GetRoleDetailParams) {
    return this.roleService.findById(query.id);
  }

  /**
   * 更新角色
   */
  @Post("update")
  @RequirePermission("system:role:update")
  @ApiSuccessResponse("更新角色成功")
  async update(@Body() param: UpdateRoleParams) {
    await this.roleService.update(param.id, param);
    return { success: true };
  }

  /**
   * 删除角色
   */
  @Post("delete")
  @RequirePermission("system:role:delete")
  @ApiSuccessResponse("删除角色成功")
  async delete(@Body() param: DeleteRoleParams) {
    await this.roleService.delete(param.id);
    return { success: true };
  }

  /**
   * 设置角色权限
   */
  @Post("set-permissions")
  @RequirePermission("system:role:set_permission")
  @ApiSuccessResponse("设置角色权限成功")
  async setPermissions(@Body() param: SetPermissionsParams) {
    await this.roleService.setPermissions(param);
    return { success: true };
  }

  /**
   * 获取角色权限树
   */
  @Get("permissions")
  @RequirePermission("system:role:view")
  @ApiDataArrayResponse(RolePermissionTreeNode, "获取角色权限树成功")
  async getPermissions(@Query() query: GetPermissionsParams): Promise<RolePermissionTreeNode[]> {
    return this.roleService.getPermissions(query.roleId);
  }
}
