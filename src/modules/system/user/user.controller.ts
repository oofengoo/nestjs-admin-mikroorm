import { Controller, Get, Post, Body, Query } from "@nestjs/common";
import { UserService } from "./user.service";
import { CreateUserParams, QueryUserParams } from "./user.params";
import { UserListResult } from "./user.result";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ApiPageResponse, ApiSuccessResponse } from "@/common/decorators/api-response.decorator";
import { RequirePermission } from "@/common/decorators/require-permission.decorator";

@ApiTags("System user - 用户")
@ApiBearerAuth("bearer")
@Controller("user")
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * 创建用户
   */
  @Post("create")
  @RequirePermission("system:user:create")
  @ApiSuccessResponse("创建用户成功")
  async create(@Body() createUserDto: CreateUserParams) {
    await this.userService.create(createUserDto);
    return { success: true };
  }

  /**
   * 分页查询用户列表
   */
  @Get("list")
  @RequirePermission("system:user:view")
  @ApiPageResponse(UserListResult)
  async findAll(@Query() query: QueryUserParams) {
    return this.userService.findAll(query);
  }
}
