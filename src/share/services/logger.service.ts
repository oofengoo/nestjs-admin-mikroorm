import { Injectable, LoggerService as NestLoggerService } from "@nestjs/common";
import * as log4js from "log4js";
import { createLog4jsConfig } from "../../common/config/log4js.config";
import { AppConfigService } from "./app-config.service";

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: log4js.Logger;
  private errorLogger: log4js.Logger;
  private static isConfigured = false;

  constructor(private readonly appConfigService: AppConfigService) {
    // 确保log4js只配置一次
    if (!LoggerService.isConfigured) {
      const log4jsConfig = createLog4jsConfig(this.appConfigService);
      log4js.configure(log4jsConfig);
      LoggerService.isConfigured = true;
    }

    this.logger = log4js.getLogger();
    this.errorLogger = log4js.getLogger("error");
  }

  /**
   * 格式化消息
   */
  private formatMessage(message: any, context?: string): string {
    const msg = typeof message === "object" ? JSON.stringify(message) : String(message);
    return context ? `[${context}] ${msg}` : msg;
  }

  /**
   * 信息日志
   */
  log(message: any, context?: string) {
    this.logger.info(this.formatMessage(message, context));
  }

  /**
   * 错误日志
   */
  error(message: any, trace?: string, context?: string) {
    const formattedMessage = this.formatMessage(message, context);
    if (trace) {
      this.errorLogger.error(formattedMessage, "\n", trace);
    } else {
      this.errorLogger.error(formattedMessage);
    }
  }

  /**
   * 警告日志
   */
  warn(message: any, context?: string) {
    this.logger.warn(this.formatMessage(message, context));
  }

  /**
   * 调试日志
   */
  debug(message: any, context?: string) {
    this.logger.debug(this.formatMessage(message, context));
  }

  /**
   * 详细日志
   */
  verbose(message: any, context?: string) {
    this.logger.trace(this.formatMessage(message, context));
  }

  /**
   * 致命错误日志
   */
  fatal(message: any, context?: string) {
    this.errorLogger.fatal(this.formatMessage(message, context));
  }

  /**
   * 获取指定类别的日志器
   */
  getLogger(category?: string): log4js.Logger {
    return log4js.getLogger(category);
  }

  /**
   * 关闭日志系统
   */
  shutdown(): Promise<void> {
    return new Promise((resolve) => {
      log4js.shutdown(() => {
        resolve();
      });
    });
  }
}
