import { SetMetadata } from "@nestjs/common";

/**
 * 公开接口装饰器
 * 用于标记公开接口，无需登录即可访问
 * 使用方式：@Public
 */
export const PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(PUBLIC_KEY, true);
