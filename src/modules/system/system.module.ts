import { Module } from "@nestjs/common";
import { RouterModule } from "@nestjs/core";
import { UserModule } from "./user/user.module";
import { MenuModule } from "./menu/menu.module";
import { RoleModule } from "./role/role.module";
import { UserRoleModule } from "./user-role/user-role.module";
import { AuthorizationModule } from "./authorization/authorization.module";

@Module({
  imports: [
    RouterModule.register([
      {
        path: "system",
        children: [UserModule, MenuModule, RoleModule, UserRoleModule],
      },
    ]),

    UserModule,
    MenuModule,
    RoleModule,
    UserRoleModule,
    AuthorizationModule,
  ],
})
export class SystemModule {}
