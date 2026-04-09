import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";
import { LoggerService } from "./share/services/logger.service";
import { AppConfigService } from "./share/services/app-config.service";
import { TransformInterceptor } from "./common/interceptors/transform.interceptor";
import { GlobalExceptionFilter } from "./common/filters/global-exception.filter";
import { setupSwagger } from "./common/config/swagger.config"; // 引入封装函数
import { BusinessException } from "@/common/exceptions/business.exception";
import type { ValidationError } from "class-validator";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // 配置全局验证管道
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // 自动过滤掉未在DTO中定义的字段（防止恶意提交额外字段）
      transform: true, // 自动将请求数据转换为DTO类的实例（支持类型转换，如字符串转数字）
      // 自定义异常工厂：将参数校验错误统一包装为业务异常，HTTP层仍返回200
      exceptionFactory: (errors: ValidationError[]) => {
        const messages = errors
          .map((e) => {
            const constraints = Object.values(e.constraints || {});
            return constraints[0]; // 只取第一条错误信息
          })
          .filter(Boolean)
          .join("; ");
        return new BusinessException(messages || "参数校验失败", "VALIDATION_ERROR");
      },
    })
  );

  // 配置全局日志服务
  app.useLogger(app.get(LoggerService));

  // 配置全局响应拦截器
  app.useGlobalInterceptors(new TransformInterceptor());

  // 配置全局异常过滤器
  app.useGlobalFilters(new GlobalExceptionFilter(app.get(LoggerService)));

  // 添加 Swagger 配置
  setupSwagger(app);

  // 获取配置服务
  const configService = app.get(AppConfigService);
  const port = configService.appConfig.port;

  await app.listen(port);

  const logger = app.get(LoggerService);
  logger.log(`Server running on ${await app.getUrl()}`);
  logger.log(`Application: ${configService.appConfig.name} v${configService.appConfig.version}`);
  logger.log(`Swagger UI available at ${await app.getUrl()}/api-docs`);
  logger.log(`Scalar API Reference available at ${await app.getUrl()}/reference`);
}

bootstrap().catch((error) => {
  // 启动失败时使用console.error作为fallback
  console.error("启动应用程序时发生错误:", error);
  process.exit(1);
});
