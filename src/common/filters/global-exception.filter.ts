import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Request, Response } from "express";
import { BusinessException } from "../exceptions/business.exception";
import { IBaseResponse } from "../interfaces/response.interface";
import { LoggerService } from "../../share/services/logger.service";

@Catch()
@Injectable()
export class GlobalExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: LoggerService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { httpStatus, errorResponse } = this.buildErrorResponse(exception);

    this.logException(exception, request, httpStatus);

    response.status(httpStatus).json(errorResponse);
  }

  private buildErrorResponse(exception: unknown): {
    httpStatus: number;
    errorResponse: IBaseResponse;
  } {
    // 1. 业务异常（返回 200，业务状态码在 response.code 中）
    if (exception instanceof BusinessException) {
      return {
        httpStatus: exception.getStatus(),
        errorResponse: {
          code: exception.getStatus(),
          message: exception.message,
          data: exception.getErrorData() ?? null,
          status: exception.getErrorStatus(),
        },
      };
    }

    // 2. 未授权异常
    if (exception instanceof UnauthorizedException) {
      const exceptionResponse = exception.getResponse();
      const message = this.extractMessage(exceptionResponse, "身份认证失败，请重新登录");
      return {
        httpStatus: HttpStatus.UNAUTHORIZED,
        errorResponse: {
          code: HttpStatus.UNAUTHORIZED,
          message,
          data: null,
          status: "UNAUTHORIZED",
        },
      };
    }

    // 3. 禁止访问异常
    if (exception instanceof ForbiddenException) {
      const exceptionResponse = exception.getResponse();
      const message = this.extractMessage(exceptionResponse, "没有权限访问该资源");
      return {
        httpStatus: HttpStatus.FORBIDDEN,
        errorResponse: {
          code: HttpStatus.FORBIDDEN,
          message,
          data: null,
          status: "FORBIDDEN",
        },
      };
    }

    // 4. 资源不存在异常
    if (exception instanceof NotFoundException) {
      const exceptionResponse = exception.getResponse();
      const message = this.extractMessage(exceptionResponse, "请求的资源不存在");
      return {
        httpStatus: HttpStatus.NOT_FOUND,
        errorResponse: {
          code: HttpStatus.NOT_FOUND,
          message,
          data: null,
          status: "NOT_FOUND",
        },
      };
    }

    // 5. 参数验证异常
    if (exception instanceof BadRequestException) {
      const exceptionResponse = exception.getResponse();
      const message = this.extractValidationMessage(exceptionResponse);
      return {
        httpStatus: HttpStatus.BAD_REQUEST,
        errorResponse: {
          code: HttpStatus.BAD_REQUEST,
          message,
          data: null,
          status: "BAD_REQUEST",
        },
      };
    }

    // 6. 其他 HTTP 异常
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const message = this.extractMessage(exceptionResponse, exception.message);
      return {
        httpStatus: status,
        errorResponse: {
          code: status,
          message,
          data: null,
          status: this.getStatusByHttpCode(status),
        },
      };
    }

    // 7. 未知异常（系统错误）
    const errorMessage =
      process.env.NODE_ENV === "production" ? "服务器内部错误" : this.getErrorMessage(exception);

    return {
      httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
      errorResponse: {
        code: HttpStatus.INTERNAL_SERVER_ERROR,
        message: errorMessage,
        data: process.env.NODE_ENV === "production" ? null : this.getErrorDetails(exception),
        status: "SERVER_ERROR",
      },
    };
  }

  /**
   * 提取异常响应中的消息
   */
  private extractMessage(exceptionResponse: string | object, defaultMessage: string): string {
    if (typeof exceptionResponse === "string") {
      return exceptionResponse;
    }

    const resp = exceptionResponse as Record<string, any>;
    return resp.message ?? defaultMessage;
  }

  /**
   * 提取 class-validator 验证错误信息
   */
  private extractValidationMessage(exceptionResponse: string | object): string {
    if (typeof exceptionResponse === "string") {
      return exceptionResponse;
    }

    const resp = exceptionResponse as Record<string, any>;
    if (Array.isArray(resp.message)) {
      return resp.message.join("; ");
    }

    return resp.message ?? "请求参数错误";
  }

  /**
   * 根据 HTTP 状态码获取业务状态
   */
  private getStatusByHttpCode(httpCode: number): string {
    const statusMap: Record<number, string> = {
      400: "BAD_REQUEST",
      401: "UNAUTHORIZED",
      403: "FORBIDDEN",
      404: "NOT_FOUND",
      405: "METHOD_NOT_ALLOWED",
      408: "REQUEST_TIMEOUT",
      409: "CONFLICT",
      422: "UNPROCESSABLE_ENTITY",
      429: "TOO_MANY_REQUESTS",
      500: "SERVER_ERROR",
      502: "BAD_GATEWAY",
      503: "SERVICE_UNAVAILABLE",
      504: "GATEWAY_TIMEOUT",
    };

    return statusMap[httpCode] ?? "ERROR";
  }

  /**
   * 获取错误消息
   */
  private getErrorMessage(exception: unknown): string {
    if (exception instanceof Error) {
      return exception.message;
    }
    return String(exception);
  }

  /**
   * 获取错误详情（仅开发环境）
   */
  private getErrorDetails(exception: unknown): any {
    if (exception instanceof Error) {
      return {
        name: exception.name,
        message: exception.message,
        stack: exception.stack?.split("\n").slice(0, 5), // 只返回前5行堆栈
      };
    }
    return null;
  }

  /**
   * 记录异常日志
   */
  private logException(exception: unknown, request: Request, httpStatus: number): void {
    const method = request.method;
    const url = request.url;
    const userAgent = request.headers["user-agent"] || "unknown";
    const ip = request.ip || request.socket.remoteAddress || "unknown";
    const prefix = `[${method} ${url}] [${httpStatus}] [IP: ${ip}]`;

    // 业务异常使用 warn 级别
    if (exception instanceof BusinessException) {
      this.logger.warn(`${prefix} ${exception.message}`, "GlobalExceptionFilter");
      return;
    }

    // 客户端错误（4xx）使用 warn 级别
    if (exception instanceof HttpException && httpStatus < 500) {
      this.logger.warn(
        `${prefix} ${exception.message} [UA: ${userAgent}]`,
        "GlobalExceptionFilter"
      );
      return;
    }

    // 服务器错误（5xx）和未知错误使用 error 级别
    if (exception instanceof HttpException) {
      this.logger.error(`${prefix} ${exception.message}`, exception.stack, "GlobalExceptionFilter");
      return;
    }

    if (exception instanceof Error) {
      this.logger.error(
        `${prefix} ${exception.message} [UA: ${userAgent}]`,
        exception.stack,
        "GlobalExceptionFilter"
      );
      return;
    }

    this.logger.error(`${prefix} ${String(exception)}`, undefined, "GlobalExceptionFilter");
  }
}
