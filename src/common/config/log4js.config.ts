import { join, isAbsolute } from "path";
import { AppConfigService } from "../../share/services/app-config.service";

/**
 * 创建 log4js 配置
 * @param configService 应用配置服务
 * @returns log4js 配置对象
 */
export function createLog4jsConfig(configService: AppConfigService) {
  // 环境变量配置
  const isDevelopment = configService.isDevelopment;

  // 从配置服务获取日志配置
  const logConfig = configService.logConfig;

  // 日志配置参数（仅保留与 dateFile 有关的关键项）
  const LOG_CONFIG = {
    numBackups: logConfig.backups,
    logLevel: logConfig.level,
    enableCallStack: isDevelopment, // 开发环境启用调用栈
  };

  // 日志目录配置（兼容绝对/相对路径）
  const baseLogPath = isAbsolute(logConfig.dir)
    ? logConfig.dir
    : join(process.cwd(), logConfig.dir);

  return {
    appenders: {
      // 控制台输出 - 开发环境彩色，生产环境简洁
      console: {
        type: "console",
        layout: {
          type: "pattern",
          pattern: isDevelopment
            ? "[%d{yyyy-MM-dd hh:mm:ss.SSS}] [%p] [%c] - %[%m%]"
            : "[%d{yyyy-MM-dd hh:mm:ss.SSS}] [%p] [%c] - %m",
        },
      },

      // 应用日志 - 按日期滚动
      appFile: {
        type: "dateFile",
        filename: join(baseLogPath, "app.log"),
        pattern: "yyyy-MM-dd",
        alwaysIncludePattern: true,
        keepFileExt: true,
        numBackups: LOG_CONFIG.numBackups,
        compress: true, // 启用压缩
        layout: {
          type: "pattern",
          pattern: "[%d{yyyy-MM-dd hh:mm:ss.SSS}] [%p] [%c] [%X{traceId}] - %m",
        },
      },

      // 错误日志
      errorFile: {
        type: "dateFile",
        filename: join(baseLogPath, "error.log"),
        pattern: "yyyy-MM-dd",
        alwaysIncludePattern: true,
        keepFileExt: true,
        numBackups: LOG_CONFIG.numBackups,
        compress: true,
        layout: {
          type: "pattern",
          pattern: isDevelopment
            ? "[%d{yyyy-MM-dd hh:mm:ss.SSS}] [%p] [%c] [%X{traceId}] - %m%n%s"
            : "[%d{yyyy-MM-dd hh:mm:ss.SSS}] [%p] [%c] [%X{traceId}] - %m%n%s",
        },
      },

      // 仅错误级别的过滤器
      errorOnly: {
        type: "logLevelFilter",
        appender: "errorFile",
        level: "error",
      },
    },

    categories: {
      default: {
        appenders: ["console"],
        level: LOG_CONFIG.logLevel,
        enableCallStack: LOG_CONFIG.enableCallStack,
      },

      // 错误类别
      error: {
        appenders: ["console", "errorOnly"],
        level: "error",
        enableCallStack: LOG_CONFIG.enableCallStack,
      },

      // 数据库日志
      database: {
        appenders: isDevelopment ? ["console", "appFile"] : ["appFile"],
        level: isDevelopment ? "debug" : "warn",
        enableCallStack: LOG_CONFIG.enableCallStack,
      },
    },

    // 禁用集群模式下的日志重复
    disableClustering: true,
  };
}
