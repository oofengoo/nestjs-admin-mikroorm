/**
 * 统一响应格式接口
 * 所有API响应（成功和异常）都必须遵循此格式
 */
export interface IBaseResponse<T = any> {
  code: number;
  message: string;
  data: T;
  status: string;
}

/** 分页信息接口（供 IPaginationRespData.pagination 使用） */
export interface IPaginationInfo {
  pageIndex: number;
  pageSize: number;
  total: number;
}

/**
 * 列表响应数据结构接口
 */
export interface IListRespData<T = any> {
  list: T[];
}

/**
 * 分页响应数据结构接口
 */
export interface IPaginationRespData<T = any> extends IListRespData<T> {
  pagination: IPaginationInfo;
}

/**
 * 对象响应数据结构接口
 */
export interface IObjectRespData<T = any> {
  info: T;
}
