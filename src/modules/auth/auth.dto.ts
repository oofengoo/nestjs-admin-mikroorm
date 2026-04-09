import { StringValidator } from "../../common/validators/validators.decorator";
import { UserInfo } from "../../common/strategies/jwt.strategy";
import { MenuTreeNode } from "../system/menu/menu.result";

export class LoginParams {
  /**
   * 用户名
   * @example "admin"
   */
  @StringValidator({
    required: true,
    maxLength: 50,
    message: "用户名不能为空",
  })
  username: string;

  /**
   * 密码
   * @example "123456"
   */
  @StringValidator({
    required: true,
    minLength: 6,
    maxLength: 15,
    message: "密码不能为空",
  })
  password: string;
}

export class LoginResult {
  /**
   * 访问令牌
   */
  accessToken: string;

  /**
   * 令牌类型
   * @example "Bearer"
   */
  tokenType: string;

  /**
   * 过期时间（秒）
   * @example 3600
   */
  expiresIn: number;

  /**
   * 当前登录用户信息
   */
  user: UserInfo;
}

export class LoginResultPayload extends LoginResult {
  /**
   * 角色编码列表
   * @example ["admin"]
   */
  roleCodes: string[];

  /**
   * 权限编码列表
   * @example ["system:user:view", "system:user:create"]
   */
  permissionCodes: string[];

  /**
   * 当前用户可访问菜单树
   */
  menus: MenuTreeNode[];

  /**
   * 是否为超级管理员
   * @example false
   */
  isSuperAdmin: boolean;
}

export class TokenVerifyResult {
  /**
   * 令牌是否有效
   * @example true
   */
  valid: boolean;

  /**
   * 当前用户信息
   */
  user: UserInfo;
}

export class LogoutResult {
  /**
   * 登出结果消息
   * @example "登出成功，请在客户端清除令牌"
   */
  message: string;
}
