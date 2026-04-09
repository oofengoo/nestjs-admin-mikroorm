/**
 * 判断是否为空 {},[],'',null,undefined
 * @param value - 要检查的值
 * @returns 如果值为空则返回 true，否则返回 false
 */
export function isEmpty(value: unknown): boolean {
  // 处理 null 和 undefined
  if (value === null || value === undefined) {
    return true;
  }

  // 处理字符串
  if (typeof value === "string") {
    return value.length === 0;
  }

  // 处理数组
  if (Array.isArray(value)) {
    return value.length === 0;
  }

  // 处理对象
  if (typeof value === "object" && value !== null) {
    // 检查是否为普通对象
    if (Object.prototype.toString.call(value) === "[object Object]") {
      return Object.keys(value).length === 0;
    }
    // 对于其他对象类型（如 Date, RegExp 等），认为不为空
    return false;
  }

  // 其他类型（number, boolean, function 等）认为不为空
  return false;
}
