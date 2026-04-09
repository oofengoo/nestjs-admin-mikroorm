import { IPaginationInfo, IPaginationRespData } from "@/common/interfaces/response.interface";

/**
 * 创建分页结果的工具函数
 * @param list 数据列表
 * @param pagination 分页信息
 * @returns 分页结果
 */
export const toPage = <T>(list: T[], pagination: IPaginationInfo): IPaginationRespData<T> => ({
  list,
  pagination,
});

/**
 * 计算分页偏移量
 * @param pageIndex 页码（从1开始）
 * @param pageSize 每页大小
 * @returns 偏移量
 */
export const calculateOffset = (pageIndex: number, pageSize: number): number => {
  return (pageIndex - 1) * pageSize;
};

/**
 * 计算总页数
 * @param total 总记录数
 * @param pageSize 每页大小
 * @returns 总页数
 */
export const calculateTotalPages = (total: number, pageSize: number): number => {
  return Math.ceil(total / pageSize);
};
