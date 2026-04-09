import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { AppConfigService } from "../../share/services/app-config.service";

/**
 * JWT认证策略
 * 用于验证JWT令牌的有效性
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly configService: AppConfigService) {
    super({
      // 从Authorization header中提取Bearer token
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      // 不忽略过期时间
      ignoreExpiration: false,
      // JWT密钥
      secretOrKey: configService.jwtConfig.secret,
    });
  }

  /**
   * 验证JWT payload
   * @param payload JWT解码后的载荷
   * @returns 用户信息对象
   */
  validate(payload: JwtPayload): UserInfo {
    if (!payload.sub) {
      throw new UnauthorizedException("无效的令牌：缺少用户标识");
    }

    // 直接从JWT payload获取用户信息，提高性能
    // TODO: 后续可以集成Redis缓存来验证用户状态
    return {
      userId: payload.sub,
      username: payload.username,
    };
  }
}

/**
 * JWT载荷接口
 */
export interface JwtPayload {
  /** 用户ID */
  sub: number;
  /** 用户名 */
  username: string;
  /** 签发时间 */
  iat?: number;
  /** 过期时间 */
  exp?: number;
}

/**
 * 用户信息接口
 */
export class UserInfo {
  @ApiProperty({ description: "用户ID", example: 1 })
  userId: number;

  @ApiProperty({ description: "用户名", example: "admin" })
  username: string;
}
