import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { SystemModule } from "./modules/system/system.module";
import { AuthModule } from "./modules/auth/auth.module";
import { MikroOrmModule } from "@mikro-orm/nestjs";
import { MySqlDriver } from "@mikro-orm/mysql";
import { ConfigModule } from "@nestjs/config";
import { yamlConfigLoader } from "./common/config/yaml-config.loader";
import { SharedModule } from "./share/shared.module";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { AppConfigService } from "./share/services/app-config.service";
import { PermissionGuard } from "./common/guards/permission.guard";
import { AuthorizationModule } from "./modules/system/authorization/authorization.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [yamlConfigLoader],
    }),
    MikroOrmModule.forRootAsync({
      driver: MySqlDriver as any,
      imports: [SharedModule],
      inject: [AppConfigService],
      useFactory: (configService: AppConfigService) => configService.mikroOrmConfig,
    }),
    SystemModule,
    AuthModule,
    SharedModule,
    AuthorizationModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionGuard,
    },
  ],
})
export class AppModule {}
