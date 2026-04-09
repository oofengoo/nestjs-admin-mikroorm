import { HttpException, HttpStatus } from "@nestjs/common";

/**
 * 业务异常类,
 * 用于处理所有业务逻辑相关的异常，状态码还是返回200
 */
export class BusinessException extends HttpException {
  private errorStatus: string;
  private errorData?: any;

  constructor(
    message: string,
    errorStatus: string = "SUCCESS",
    errorData?: any,
    // 增加状态码参数，默认值为200
    public statusCode: HttpStatus = HttpStatus.OK
  ) {
    super(message, statusCode);
    this.errorStatus = errorStatus;
    this.errorData = errorData;
  }

  getErrorStatus(): string {
    return this.errorStatus;
  }

  getErrorData(): any {
    return this.errorData;
  }
}
