import { Controller, Get, Post, Body, Query } from "@nestjs/common";
import { MenuService } from "./menu.service";
import { CreateMenuParams, UpdateMenuParams, DeleteMenuParams } from "./menu.params";
import { MenuTreeNode } from "./menu.result";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { RequirePermission } from "@/common/decorators/require-permission.decorator";
import { NumberValidator } from "@/common/validators/validators.decorator";
import {
  ApiDataArrayResponse,
  ApiDataResponse,
  ApiSuccessResponse,
} from "@/common/decorators/api-response.decorator";
import { ApiProperty } from "@nestjs/swagger";

class MenuDetailQuery {
  @ApiProperty({ description: "菜单ID", example: 1 })
  @NumberValidator({
    required: true,
    min: 1,
    isInt: true,
  })
  id: number;
}

@ApiTags("System menu - 菜单")
@ApiBearerAuth("bearer")
@Controller("menu")
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  /**
   * 创建菜单并定义菜单权限
   */
  @Post("create")
  @RequirePermission("system:menu:create")
  @ApiSuccessResponse("创建菜单成功")
  async create(@Body() param: CreateMenuParams) {
    await this.menuService.create(param);
    return { success: true };
  }

  /**
   * 查询菜单树及菜单权限定义
   */
  @Get("list")
  @RequirePermission("system:menu:view")
  @ApiDataArrayResponse(MenuTreeNode, "获取菜单树成功")
  async findAll(): Promise<MenuTreeNode[]> {
    return this.menuService.findAll();
  }

  /**
   * 查询菜单详情
   */
  @Get("detail")
  @RequirePermission("system:menu:view")
  @ApiDataResponse(MenuTreeNode, "获取菜单详情成功")
  async findById(@Query() query: MenuDetailQuery) {
    return this.menuService.findById(query.id);
  }

  /**
   * 更新菜单及其权限定义
   */
  @Post("update")
  @RequirePermission("system:menu:update")
  @ApiSuccessResponse("更新菜单成功")
  async update(@Body() param: UpdateMenuParams) {
    await this.menuService.update(param.id, param);
    return { success: true };
  }

  /**
   * 删除菜单
   */
  @Post("delete")
  @RequirePermission("system:menu:delete")
  @ApiSuccessResponse("删除菜单成功")
  async delete(@Body() param: DeleteMenuParams) {
    await this.menuService.delete(param.id);
    return { success: true };
  }
}
