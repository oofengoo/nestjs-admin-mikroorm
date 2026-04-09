import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Request } from "express";
import { AuthorizationService } from "@/modules/system/authorization/authorization.service";
import { REQUIRE_PERMISSION_KEY } from "../decorators/require-permission.decorator";
import { PUBLIC_KEY } from "../decorators/public.decorator";

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authorizationService: AuthorizationService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = (request as any).user;

    if (!user?.userId) {
      throw new UnauthorizedException("未登录或登录已过期");
    }

    const requiredPermissions =
      this.reflector.getAllAndOverride<string[]>(REQUIRE_PERMISSION_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    if (requiredPermissions.length === 0) {
      return true;
    }

    const hasPermission = await this.authorizationService.hasPermissions(
      user.userId,
      requiredPermissions
    );

    if (!hasPermission) {
      throw new ForbiddenException("没有操作权限");
    }

    return true;
  }
}
