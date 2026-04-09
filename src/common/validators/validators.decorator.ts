// src/common/validators/validators.decorator.ts
import { applyDecorators } from "@nestjs/common";
import {
  IsString,
  IsNumber,
  IsOptional,
  MinLength,
  MaxLength,
  Min,
  Max,
  IsInt,
  IsNotEmpty,
} from "class-validator";
import { Transform, Type } from "class-transformer";
import { StringValidatorOptions, NumberValidatorOptions } from "./validator.types";

/**
 * 字符串校验装饰器
 * 支持配置：是否可选、长度限制、自动trim、错误消息等
 *
 * @param {StringValidatorOptions} options - 校验配置选项
 * @param {boolean} [options.required=false] - 是否必填（默认：false，即可选）
 * @param {number} [options.minLength] - 最小长度限制（可选）
 * @param {number} [options.maxLength] - 最大长度限制（可选）
 * @param {boolean} [options.trim=false] - 是否自动去除首尾空格（默认：false）
 * @param {string} [options.message] - 基础字符串校验错误消息
 * @param {string} [options.minLengthMessage] - 最小长度校验失败消息（默认："长度不能少于 X 个字符"）
 * @param {string} [options.maxLengthMessage] - 最大长度校验失败消息（默认："长度不能超过 X 个字符"）
 * @returns {PropertyDecorator} 组合后的属性装饰器
 */
export function StringValidator(options: StringValidatorOptions = {}) {
  const {
    required = false,
    minLength,
    maxLength,
    trim = false,
    message,
    minLengthMessage,
    maxLengthMessage,
  } = options;

  const decorators: PropertyDecorator[] = [Type(() => String)];
  decorators.push(IsString({ message }));

  if (!required) {
    decorators.push(IsOptional());
  } else {
    decorators.push(IsNotEmpty());
  }

  // 长度限制
  if (minLength) {
    decorators.push(
      MinLength(minLength, {
        message: minLengthMessage || `长度不能少于 ${minLength} 个字符`,
      })
    );
  }
  if (maxLength) {
    decorators.push(
      MaxLength(maxLength, {
        message: maxLengthMessage || `长度不能超过 ${maxLength} 个字符`,
      })
    );
  }

  // 自动trim处理
  if (trim) {
    decorators.push(
      Transform(({ value }) => {
        return (value as string | undefined)?.trim();
      })
    );
  }

  return applyDecorators(...decorators);
}

/**
 * 数字校验装饰器
 * 支持配置：是否可选、数值范围限制、是否为整数、错误消息等
 *
 * @param {NumberValidatorOptions} options - 校验配置选项
 * @param {boolean} [options.required=false] - 是否必填（默认：false，即可选）
 * @param {number} [options.min] - 最小值限制（可选）
 * @param {number} [options.max] - 最大值限制（可选）
 * @param {boolean} [options.isInt=false] - 是否必须为整数（默认：false）
 * @param {string} [options.message] - 基础数字校验错误消息
 * @param {string} [options.minMessage] - 最小值校验失败消息（默认："不能小于 X"）
 * @param {string} [options.maxMessage] - 最大值校验失败消息（默认："不能大于 X"）
 * @param {string} [options.intMessage] - 整数校验失败消息（默认："必须是整数"）
 * @returns {PropertyDecorator} 组合后的属性装饰器
 */
export function NumberValidator(options: NumberValidatorOptions = {}) {
  const {
    required = false,
    min,
    max,
    isInt = false,
    message,
    minMessage,
    maxMessage,
    intMessage,
  } = options;

  const decorators: PropertyDecorator[] = [Type(() => Number)];
  decorators.push(IsNumber({}, { message }));

  if (!required) {
    decorators.push(IsOptional());
  } else {
    decorators.push(IsNotEmpty());
  }

  // 数值范围限制
  if (min !== undefined) {
    decorators.push(
      Min(min, {
        message: minMessage || `不能小于 ${min}`,
      })
    );
  }
  if (max !== undefined) {
    decorators.push(
      Max(max, {
        message: maxMessage || `不能大于 ${max}`,
      })
    );
  }

  // 整数校验
  if (isInt) {
    decorators.push(
      IsInt({
        message: intMessage || "必须是整数",
      })
    );
  }

  return applyDecorators(...decorators);
}
