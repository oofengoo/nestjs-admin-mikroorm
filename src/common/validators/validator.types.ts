/**
 * 公共校验配置（所有校验器的基础配置）
 */
export interface BaseValidatorOptions {
  required?: boolean; // 是否必填（默认值为 false，即可选）
  message?: string; // 基础校验错误消息（各类型通用）
}

/**
 * 字符串校验配置（继承公共配置）
 */
export interface StringValidatorOptions extends BaseValidatorOptions {
  minLength?: number; // 最小长度
  maxLength?: number; // 最大长度
  trim?: boolean; // 是否自动去除首尾空格
  minLengthMessage?: string; // 最小长度错误消息
  maxLengthMessage?: string; // 最大长度错误消息
}

/**
 * 数字校验配置（继承公共配置）
 */
export interface NumberValidatorOptions extends BaseValidatorOptions {
  min?: number; // 最小值
  max?: number; // 最大值
  isInt?: boolean; // 是否必须为整数
  minMessage?: string; // 最小值错误消息
  maxMessage?: string; // 最大值错误消息
  intMessage?: string; // 整数校验错误消息
}
