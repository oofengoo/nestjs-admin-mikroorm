# nest-mysql-mikroorm

一个基于 `NestJS 11`、`MySQL`、`MikroORM 7` 的后台管理系统后端示例项目，内置认证、RBAC 权限、菜单/按钮级授权、统一响应封装、参数校验、日志与接口文档等常见基础能力，适合作为管理后台、权限系统或中后台项目的后端骨架。

## 项目亮点

- 基于 `NestJS + MikroORM + MySQL` 的清晰分层结构，适合继续扩展业务模块。
- 内置 `JWT` 登录认证，包含登录、用户信息获取、令牌校验、退出登录等基础能力。
- 提供完整 `RBAC` 权限模型，覆盖用户、角色、菜单、按钮及它们之间的关联关系。
- 支持菜单级 + 按钮级细粒度权限控制，适合对接管理后台前端权限体系。
- 统一封装成功响应与异常响应，接口风格稳定，前后端联调更省心。
- 提供组合式校验装饰器，减少重复样板代码，DTO 编写更轻量。
- 提供 Swagger 响应装饰器，能自动生成统一格式的接口文档。
- 使用 YAML 管理多环境配置，并通过配置服务统一读取。
- 基于 `log4js` 的日志体系，支持控制台输出、按天切分、错误日志分流。

## 功能特性

当前项目已经包含以下核心模块：

- 认证模块：登录、获取当前用户、Token 校验、退出登录
- 用户管理：创建用户、分页查询用户、为用户分配角色、移除角色
- 角色管理：创建角色、分页查询、详情、更新、删除、权限分配
- 菜单管理：菜单树查询、创建、更新、删除
- 按钮管理：按钮查询、创建、更新、删除
- 授权模块：查询用户权限树、角色权限树、按钮权限校验

## 封装设计亮点

除了基础 CRUD，这个项目更值得强调的是一些可复用的基础封装。

### 1. 易用的组合式校验装饰器

项目对 `class-validator` / `class-transformer` 进行了二次封装，提供了 `StringValidator`、`NumberValidator` 等装饰器，统一处理：

- 必填/非必填
- 最小值、最大值、长度限制
- 自动类型转换
- 自动 `trim`
- 统一错误消息风格

示例：

```ts
export class LoginParams {
  @StringValidator({
    required: true,
    maxLength: 50,
    message: "用户名不能为空",
  })
  username: string;

  @StringValidator({
    required: true,
    minLength: 6,
    maxLength: 15,
    message: "密码不能为空",
  })
  password: string;
}
```

这类封装让 DTO 更简洁，也更容易在团队内保持一致。

### 2. Swagger 响应装饰器封装

项目提供了 `ApiListResponse`、`ApiPageResponse`、`ApiObjectResponse` 等装饰器，用来描述统一响应结构，减少为 Swagger 手写重复模型的成本。

示例：

```ts
@Get("list")
@ApiPageResponse(UserListResult)
async findAll(@Query() query: QueryUserParams) {
  return this.userService.findAll(query);
}
```

这样既保留了统一响应结构，又让 Swagger 文档中的分页/列表/对象返回一目了然。

### 3. 统一响应结构

通过全局拦截器，成功响应会自动包装成统一格式：

```json
{
  "code": 200,
  "message": "SUCCESS",
  "data": {},
  "status": "SUCCESS"
}
```

对于分页结果，会在 `data` 中返回 `list + pagination` 结构，便于前端直接消费。

### 4. 全局异常处理

通过全局异常过滤器统一处理：

- 业务异常
- 参数校验异常
- 未授权异常
- 禁止访问异常
- 资源不存在异常
- 未知系统异常

这样可以保证接口错误响应结构稳定，也便于日志记录和问题定位。

### 5. 声明式权限控制

项目提供了几类权限相关装饰器：

- `@SkipAuth()`：跳过 JWT 鉴权
- `@Public()`：标记公开接口
- `@AuthButton("create")`：声明按钮级权限要求

配合全局 `JwtAuthGuard` 和 `MenuButtonGuard`，可以实现基于接口元数据的声明式访问控制。

### 6. 细粒度 RBAC 权限模型

权限模型不是简单的“用户-角色”两层，而是进一步拆分到了：

- 用户
- 角色
- 菜单
- 按钮
- 用户角色关系
- 角色菜单按钮关系

同时支持：

- 超级管理员直接拥有全部权限
- 一个用户拥有多个角色
- 多角色权限做并集合并
- 输出前端可直接使用的权限树和按钮权限数据

这对后台管理系统尤其友好。

### 7. 配置与日志基础设施

项目将配置与基础设施能力也做了统一封装：

- 基于 `config.yaml / config.development.yaml / config.production.yaml` 的多环境配置
- 通过 `AppConfigService` 统一读取应用、数据库、JWT、日志等配置
- 基于 `log4js` 输出应用日志与错误日志
- 开发环境下支持更友好的 SQL 调试与日志观察

## 技术栈

- `NestJS 11`
- `MikroORM 7`
- `MySQL`
- `TypeScript`
- `JWT / Passport`
- `class-validator`
- `Swagger`
- `log4js`
- `pnpm`

## 项目结构

```text
src
├─ common              # 通用装饰器、守卫、拦截器、过滤器、配置
├─ entities            # 数据库实体
├─ modules
│  ├─ auth             # 认证模块
│  └─ system
│     ├─ authorization # 权限服务
│     ├─ user          # 用户管理
│     ├─ role          # 角色管理
│     ├─ menu          # 菜单管理
│     ├─ button        # 按钮管理
│     └─ user-role     # 用户角色关联
├─ share               # 共享模块与服务
└─ utils               # 通用工具函数
```

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置项目

根据本地环境修改配置文件：

- `config.yaml`
- `config.development.yaml`
- `config.production.yaml`
- `.env`

重点关注以下配置：

- 应用端口
- MySQL 连接信息
- JWT 密钥
- 日志目录

### 3. 启动项目

```bash
# 开发模式
pnpm run start:dev

# 构建
pnpm run build

# 生产模式
pnpm run start:prod
```

## 接口文档

项目启动后可访问 Swagger UI：

```text
http://localhost:3000/api-docs
```

## 为什么适合做后台项目骨架

如果你准备开发一个管理后台后端，这个项目已经提前帮你处理了很多“每个项目都会重复做一遍”的事情：

- 认证与权限模型已经打底
- 常见系统管理模块已经具备基础形态
- DTO 校验方式统一
- 响应格式统一
- Swagger 文档统一
- 日志与配置管理统一

你可以在这个基础上继续新增业务模块，而不需要每次都从零搭建一套通用基础设施。
## 开发命令

```bash
pnpm run start:dev
pnpm run build
pnpm run lint
pnpm run test
pnpm run test:cov
```
