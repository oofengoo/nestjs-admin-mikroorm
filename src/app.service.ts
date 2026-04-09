import { Injectable } from "@nestjs/common";
import { LoggerService } from "./share/services/logger.service";

@Injectable()
export class AppService {
  constructor(private readonly logger: LoggerService) {}

  getHello(): string {
    try {
      // 记录信息日志
      this.logger.log("获取Hello消息", "AppService");

      // // 模拟抛出错误来测试错误日志
      // throw new Error("这是一个测试错误");

      return "Hello World!";
    } catch (error) {
      // 记录错误日志
      this.logger.error(
        "获取Hello消息时发生错误",
        error instanceof Error ? error.stack : undefined,
        "AppService"
      );
      throw error;
    }
  }
}
