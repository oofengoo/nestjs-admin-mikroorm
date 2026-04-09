import {
  Injectable,
  CallHandler,
  ExecutionContext,
  NestInterceptor,
  HttpStatus,
} from "@nestjs/common";
import { Observable, map } from "rxjs";
import { IBaseResponse } from "../interfaces/response.interface";
import { RESPONSE_SUCCESS_MSG } from "../constants/response";

/**
 * 全局响应拦截器
 * 将所有正常响应转换为统一的ApiResponse格式
 */ @Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, IBaseResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<IBaseResponse<T>> {
    return next.handle().pipe(
      map((data: T) => {
        // 组装统一响应格式
        const result: IBaseResponse<T> = {
          code: HttpStatus.OK, // 成功状态码固定为200
          message: RESPONSE_SUCCESS_MSG, // 成功提示信息
          data: data, // 业务数据，无数据时为null，类型为 T | null
          status: RESPONSE_SUCCESS_MSG, // 业务状态字符串
        };
        return result;
      })
    );
  }
}
