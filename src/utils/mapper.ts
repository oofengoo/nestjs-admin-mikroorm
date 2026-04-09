import { ClassConstructor } from "class-transformer";

/**
 * 映射到 DTO - 只返回 DTO 中定义的字段
 */
export function mapToDto<T extends object>(cls: ClassConstructor<T>, plain: unknown): T {
  const result: Record<string, unknown> = {};
  const instance = new cls();

  Object.keys(instance).forEach((key) => {
    if (plain && typeof plain === "object" && key in plain) {
      result[key] = (plain as Record<string, unknown>)[key];
    }
  });

  return result as T;
}

/**
 * 批量映射到 DTO - 只返回 DTO 中定义的字段
 */
export function mapToDtoList<T extends object>(
  cls: ClassConstructor<T>,
  plainArray: unknown[]
): T[] {
  if (plainArray.length === 0) return [];

  const instance = new cls();
  const keys = Object.keys(instance);

  return plainArray.map((item) => {
    const result: Record<string, unknown> = {};
    if (item && typeof item === "object") {
      keys.forEach((key) => {
        if (key in item) {
          result[key] = (item as Record<string, unknown>)[key];
        }
      });
    }
    return result as T;
  });
}

/**
 * 从 DTO 类中提取字段列表（用于数据库查询的 fields 选项）
 */
export function extractFields<T extends object>(cls: ClassConstructor<T>): (keyof T)[] {
  const instance = new cls();
  return Object.keys(instance) as (keyof T)[];
}
