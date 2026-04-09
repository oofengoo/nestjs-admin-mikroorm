# 校验 （完成）

# 响应拦截器（完成）

# 错误拦截器（完成）

# 配置文件（完成）

# 日志（完成）log4js

# 鉴权（完成）jwt

# swagger（完成）

```
nest-cli.json
配置插件自动根据注释生成swagger
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "plugins": [
      {
        "name": "@nestjs/swagger",
        "options": {
          "classValidatorShim": true,
          "introspectComments": true
        }
      }
    ],
    "deleteOutDir": true
  }
}

```

# 共享模块

1, 配置模块 app-config.service.ts 完成
2，日志模块 logger.service.ts 完成

# redis (TODO)

# 增删改查 mikroorm(TODO)
