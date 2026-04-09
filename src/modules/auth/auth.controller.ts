import { Controller, Post, Body, Get, Request } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginParams, LoginResultPayload, LogoutResult, TokenVerifyResult } from "./auth.dto";
import { UserInfo } from "../../common/strategies/jwt.strategy";
import { Public } from "../../common/decorators/public.decorator";
import { UserAuthorizationResult } from "../system/authorization/authorization.result";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ApiDataResponse } from "@/common/decorators/api-response.decorator";

@ApiTags("Auth - 认证")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 用户登录
   */
  @Public()
  @Post("login")
  @ApiDataResponse(LoginResultPayload, "登录成功")
  async login(@Body() loginParams: LoginParams): Promise<LoginResultPayload> {
    return await this.authService.login(loginParams);
  }

  /**
   * 获取当前登录用户信息
   */
  @Get("profile")
  @ApiBearerAuth("bearer")
  @ApiDataResponse(UserInfo, "获取当前用户成功")
  getProfile(@Request() req) {
    return req.user;
  }

  /**
   * 获取当前用户授权信息
   */
  @Get("authorization")
  @ApiBearerAuth("bearer")
  @ApiDataResponse(UserAuthorizationResult, "获取用户授权成功")
  async getAuthorization(@Request() req: any): Promise<UserAuthorizationResult> {
    return this.authService.getAuthorization(req.user.userId);
  }

  /**
   * 验证当前令牌是否有效
   */
  @Get("verify")
  @ApiBearerAuth("bearer")
  @ApiDataResponse(TokenVerifyResult, "验证令牌成功")
  verifyToken(@Request() req: any): {
    valid: boolean;
    user: UserInfo;
  } {
    return {
      valid: true,
      user: req.user,
    };
  }

  /**
   * 用户登出
   */
  @Post("logout")
  @ApiBearerAuth("bearer")
  @ApiDataResponse(LogoutResult, "登出成功")
  logout(): { message: string } {
    return {
      message: "登出成功，请在客户端清除令牌",
    };
  }
}
