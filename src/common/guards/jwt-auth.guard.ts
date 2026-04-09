import { ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";
import { Observable } from "rxjs";
import { PUBLIC_KEY } from "../decorators/public.decorator";

/**
 * JWT认证守卫
 * 继承自PassportJS的AuthGuard，支持公开路由检查
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  handleRequest<TUser = any>(err: any, user: any, info: any): TUser {
    if (err || !user) {
      if (info?.name === "TokenExpiredError") {
        throw new UnauthorizedException("令牌已过期，请重新登录");
      }
      if (info?.name === "JsonWebTokenError") {
        throw new UnauthorizedException("无效的令牌");
      }
      if (info?.name === "NotBeforeError") {
        throw new UnauthorizedException("令牌尚未生效");
      }
      throw err || new UnauthorizedException("认证失败，请先登录");
    }

    return user;
  }
}
