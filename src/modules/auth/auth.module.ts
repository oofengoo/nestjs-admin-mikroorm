import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { JwtStrategy } from "../../common/strategies/jwt.strategy";
import { AppConfigService } from "../../share/services/app-config.service";
import { SharedModule } from "../../share/shared.module";
import { UserModule } from "../system/user/user.module";
import { AuthorizationModule } from "../system/authorization/authorization.module";

/**
 * 认证模块
 * 提供JWT认证功能
 */
@Module({
  imports: [
    // 导入用户模块
    UserModule,
    // 导入授权模块
    AuthorizationModule,

    // 配置Passport模块
    PassportModule.register({
      defaultStrategy: "jwt",
      property: "user",
      session: false,
    }),

    // 配置JWT模块
    JwtModule.registerAsync({
      imports: [SharedModule],
      useFactory: (configService: AppConfigService) => ({
        secret: configService.jwtConfig.secret,
        signOptions: {
          expiresIn: configService.jwtConfig.expiresIn,
        },
      }),
      inject: [AppConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtStrategy, PassportModule, JwtModule],
})
export class AuthModule {}
