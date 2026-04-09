import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { AppConfigService } from "../../share/services/app-config.service";
import { JwtPayload, UserInfo } from "../../common/strategies/jwt.strategy";
import { UserService } from "../system/user/user.service";
import { AuthorizationService } from "../system/authorization/authorization.service";
import { LoginParams, LoginResultPayload } from "./auth.dto";
import { UserAuthorizationResult } from "../system/authorization/authorization.result";

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: AppConfigService,
    private readonly userService: UserService,
    private readonly authorizationService: AuthorizationService
  ) {}

  async login(loginParams: LoginParams): Promise<LoginResultPayload> {
    const user = await this.validateUser(loginParams.username, loginParams.password);
    if (!user) {
      throw new UnauthorizedException("用户名或密码错误");
    }

    const payload: JwtPayload = {
      sub: user.userId,
      username: user.username,
    };

    const accessToken = this.jwtService.sign(payload);
    const expiresIn = this.getTokenExpiresIn();
    const authorization = await this.authorizationService.getUserAuthorization(user.userId);

    return {
      accessToken,
      tokenType: "Bearer",
      expiresIn,
      user,
      ...authorization,
    };
  }

  async getAuthorization(userId: number): Promise<UserAuthorizationResult> {
    return this.authorizationService.getUserAuthorization(userId);
  }

  private async validateUser(username: string, password: string): Promise<UserInfo | null> {
    const user = await this.userService.findByUsername(username);
    if (!user) {
      return null;
    }

    const isPasswordValid = await this.userService.validatePassword(user, password);
    if (!isPasswordValid) {
      return null;
    }

    return {
      userId: user.id,
      username: user.username,
    };
  }

  private getTokenExpiresIn(): number {
    const expiresIn = this.configService.jwtConfig.expiresIn;

    if (typeof expiresIn === "string") {
      if (expiresIn.endsWith("h")) {
        return parseInt(expiresIn) * 3600;
      }
      if (expiresIn.endsWith("m")) {
        return parseInt(expiresIn) * 60;
      }
      if (expiresIn.endsWith("s")) {
        return parseInt(expiresIn);
      }
      return parseInt(expiresIn);
    }

    return typeof expiresIn === "number" ? expiresIn : 3600;
  }

  verifyToken(token: string): UserInfo {
    try {
      const payload = this.jwtService.verify<JwtPayload>(token);
      return {
        userId: payload.sub,
        username: payload.username,
      };
    } catch {
      throw new UnauthorizedException("无效的令牌");
    }
  }
}
