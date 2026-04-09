import { SetMetadata } from "@nestjs/common";

export const REQUIRE_PERMISSION_KEY = "requirePermission";

/**
 * 显式声明接口所需权限码
 * 使用方式：@RequirePermission("system:user:create")
 */
export const RequirePermission = (...permissionCodes: string[]) =>
  SetMetadata(REQUIRE_PERMISSION_KEY, permissionCodes);
