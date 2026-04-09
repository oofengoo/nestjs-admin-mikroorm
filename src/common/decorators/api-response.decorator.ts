import { Type } from "@nestjs/common";
import { ApiOkResponse, ApiProperty } from "@nestjs/swagger";
import { SuccessResult } from "../dto/success-result.dto";
import type {
  IPaginationRespData,
  IListRespData,
  IObjectRespData,
  IPaginationInfo,
  IBaseResponse,
} from "../interfaces/response.interface";

// 使用类实现 IPaginationInfo 接口，用于 Swagger 模型生成
class PaginationInfo implements IPaginationInfo {
  @ApiProperty({ description: "当前页码", example: 1 })
  pageIndex: number;

  @ApiProperty({ description: "每页数量", example: 10 })
  pageSize: number;

  @ApiProperty({ description: "总记录数", example: 100 })
  total: number;
}

// 装饰器配置选项
interface ApiResponseDecoratorOptions {
  type: Type<any>; // 基础数据类型（如 UserDto）
  struct?: "list" | "page" | "object"; // 响应结构类型

  description?: string; // 响应描述
}

/**
 * 自定义响应装饰器：自动处理Swagger文档和响应结构
 * 支持列表(list)、分页(page)和对象(object)三种结构
 */
export function ApiCustomResponse<T>(options: ApiResponseDecoratorOptions) {
  const { type: BaseType, struct = "object", description = "请求成功" } = options;

  // 1. 生成数据结构包装类（list、page 或 object）
  let DataWrapper: Type<IListRespData | IPaginationRespData | IObjectRespData>;

  if (struct === "list") {
    // 列表结构：{ list: T[] }
    class ListData implements IListRespData<T> {
      @ApiProperty({ type: BaseType, isArray: true, description: "数据列表" })
      list: T[];
    }
    DataWrapper = ListData;
  } else if (struct === "page") {
    // 分页结构：{ list: T[], pagination }
    class PageData implements IPaginationRespData<T> {
      @ApiProperty({ type: () => PaginationInfo, description: "分页信息" })
      pagination: PaginationInfo;

      @ApiProperty({ type: BaseType, isArray: true, description: "数据列表" })
      list: T[];
    }
    DataWrapper = PageData;
  } else {
    // 对象结构：{ info: T }
    class ObjectData implements IObjectRespData<T> {
      @ApiProperty({ type: BaseType, description: "业务数据对象" })
      info: T;
    }
    DataWrapper = ObjectData;
  }

  // 2. 生成最终响应包装类（对齐 IBaseResponse<T>）
  // typeof DataWrapper  表示构造函数类型 类型为 new (...args: any[]) => DataWrapperInstance
  // InstanceType 主要用于动态处理类类型的场景，尤其是在你无法直接引用类名，只能通过 “类的类型” 来操作时。
  // 需要动态处理类，且需要引用该类的实例类型，但又无法直接写出实例类型时（比如泛型、动态类、装饰器等场景
  class ResponseWrapper implements IBaseResponse<InstanceType<typeof DataWrapper>> {
    @ApiProperty({ description: "响应状态码", example: 200 })
    code: number;

    @ApiProperty({ description: "响应消息", example: "操作成功" })
    message: string;

    @ApiProperty({ type: DataWrapper, description: "业务数据" })
    data: InstanceType<typeof DataWrapper>;

    @ApiProperty({ description: "业务状态", example: "SUCCESS" })
    status: string;
  }

  // const responseDecorator = ApiOkResponse({ type: ResponseWrapper, description });

  return ApiOkResponse({ type: ResponseWrapper, description });
}
// Omit<A, B> 是 TS 工具类型，作用是从类型 A 中剔除 B 列出的属性；
// 快捷装饰器
export function ApiListResponse<T>(
  type: Type<T>,
  options?: Omit<ApiResponseDecoratorOptions, "type" | "struct">
) {
  return ApiCustomResponse({ type, struct: "list", ...options });
}

export function ApiPageResponse<T>(
  type: Type<T>,
  options?: Omit<ApiResponseDecoratorOptions, "type" | "struct">
) {
  return ApiCustomResponse({ type, struct: "page", ...options });
}

export function ApiObjectResponse<T>(
  type: Type<T>,
  options?: Omit<ApiResponseDecoratorOptions, "type" | "struct">
) {
  return ApiCustomResponse({ type, struct: "object", ...options });
}

export function ApiDataResponse<T>(type: Type<T>, description = "请求成功") {
  class ResponseWrapper implements IBaseResponse<T> {
    @ApiProperty({ description: "响应状态码", example: 200 })
    code: number;

    @ApiProperty({ description: "响应消息", example: "操作成功" })
    message: string;

    @ApiProperty({ type, description: "业务数据" })
    data: T;

    @ApiProperty({ description: "业务状态", example: "SUCCESS" })
    status: string;
  }

  return ApiOkResponse({ type: ResponseWrapper, description });
}

export function ApiDataArrayResponse<T>(type: Type<T>, description = "请求成功") {
  class ResponseWrapper implements IBaseResponse<T[]> {
    @ApiProperty({ description: "响应状态码", example: 200 })
    code: number;

    @ApiProperty({ description: "响应消息", example: "操作成功" })
    message: string;

    @ApiProperty({ type, isArray: true, description: "业务数据列表" })
    data: T[];

    @ApiProperty({ description: "业务状态", example: "SUCCESS" })
    status: string;
  }

  return ApiOkResponse({ type: ResponseWrapper, description });
}

export function ApiSuccessResponse(description = "操作成功") {
  return ApiDataResponse(SuccessResult, description);
}
