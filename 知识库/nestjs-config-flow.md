# NestJS 配置流程详解

## 📊 完整的配置流程图

```
┌─────────────────────────────────────────────────────────────────┐
│                    应用启动 (npm start:dev)                      │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  第1步：读取 YAML 配置文件                                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ yamlConfigLoader 函数执行                                 │   │
│  │                                                          │   │
│  │ 1. 读取 config.yaml (主配置)                             │   │
│  │    ├─ app.name: "nest-mysql-mikro"                      │   │
│  │    ├─ app.port: 3000                                    │   │
│  │    ├─ database.host: "localhost"                        │   │
│  │    └─ ...其他配置                                        │   │
│  │                                                          │   │
│  │ 2. 读取环境特定配置 (config.development.yaml)            │   │
│  │    ├─ 获取 NODE_ENV (默认: development)                 │   │
│  │    ├─ 读取 config.development.yaml                      │   │
│  │    └─ 环境配置覆盖主配置                                 │   │
│  │                                                          │   │
│  │ 3. 合并配置                                              │   │
│  │    return { ...mainConfig, ...envConfig, nodeEnv }      │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  第2步：ConfigModule 注册配置                                    │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ app.module.ts 中的 ConfigModule.forRoot()               │   │
│  │                                                          │   │
│  │ ConfigModule.forRoot({                                  │   │
│  │   isGlobal: true,        // 全局可用                    │   │
│  │   load: [yamlConfigLoader] // 使用 YAML 加载器          │   │
│  │ })                                                       │   │
│  │                                                          │   │
│  │ 作用：                                                   │   │
│  │ ✅ 执行 yamlConfigLoader 函数                            │   │
│  │ ✅ 将配置注册到 NestJS 的 DI 容器                        │   │
│  │ ✅ 使 ConfigService 可用                                │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  第3步：SharedModule 创建 AppConfigService                       │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ shared.module.ts                                         │   │
│  │                                                          │   │
│  │ @Module({                                               │   │
│  │   providers: [AppConfigService],                        │   │
│  │   exports: [AppConfigService]                           │   │
│  │ })                                                       │   │
│  │                                                          │   │
│  │ 作用：                                                   │   │
│  │ ✅ 创建 AppConfigService 实例                           │   │
│  │ ✅ 注入 ConfigService                                   │   │
│  │ ✅ 导出给其他模块使用                                   │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  第4步：AppConfigService 读取配置                               │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ app-config.service.ts                                   │   │
│  │                                                          │   │
│  │ @Injectable()                                           │   │
│  │ export class AppConfigService {                         │   │
│  │   constructor(private configService: ConfigService) {}  │   │
│  │                                                          │   │
│  │   get databaseConfig() {                                │   │
│  │     return {                                            │   │
│  │       host: this.get("database.host"),                 │   │
│  │       port: this.get<number>("database.port"),         │   │
│  │       username: this.get("database.username"),         │   │
│  │       password: this.get("database.password"),         │   │
│  │       database: this.get("database.database")          │   │
│  │     }                                                   │   │
│  │   }                                                     │   │
│  │                                                          │   │
│  │   private get<T>(key: string): T {                      │   │
│  │     const value = this.configService.get<T>(key);      │   │
│  │     if (isEmpty(value)) {                              │   │
│  │       throw new Error(`配置项 ${key} 未设置或为空`);    │   │
│  │     }                                                   │   │
│  │     return value as T;                                 │   │
│  │   }                                                     │   │
│  │ }                                                       │   │
│  │                                                          │   │
│  │ 作用：                                                   │   │
│  │ ✅ 通过 ConfigService 获取配置值                        │   │
│  │ ✅ 提供类型安全的 getter 方法                           │   │
│  │ ✅ 验证必填配置项                                       │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  第5步：MikroOrmModule 使用配置                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ app.module.ts 中的 MikroOrmModule.forRootAsync()        │   │
│  │                                                          │   │
│  │ MikroOrmModule.forRootAsync({                           │   │
│  │   driver: MySqlDriver as any,                           │   │
│  │   imports: [SharedModule],                              │   │
│  │   inject: [AppConfigService],                           │   │
│  │   useFactory: (configService: AppConfigService) =>      │   │
│  │     configService.mikroOrmConfig                        │   │
│  │ })                                                       │   │
│  │                                                          │   │
│  │ 执行流程：                                               │   │
│  │ 1. NestJS 看到 forRootAsync                             │   │
│  │ 2. 从 DI 容器中获取 AppConfigService                    │   │
│  │ 3. 调用 useFactory 函数                                 │   │
│  │ 4. 获取 configService.mikroOrmConfig                    │   │
│  │ 5. 将配置传给 MikroORM                                  │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  第6步：MikroORM 初始化                                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ MikroORM 使用接收到的配置：                              │   │
│  │                                                          │   │
│  │ {                                                       │   │
│  │   host: "localhost",                                    │   │
│  │   port: 3306,                                           │   │
│  │   user: "root",                                         │   │
│  │   password: "password",                                 │   │
│  │   dbName: "nest_mikroorm",                              │   │
│  │   entities: [...],                                      │   │
│  │   metadataProvider: ReflectMetadataProvider,            │   │
│  │   ...                                                   │   │
│  │ }                                                       │   │
│  │                                                          │   │
│  │ ✅ 连接数据库                                            │   │
│  │ ✅ 发现实体                                              │   │
│  │ ✅ 构建元数据                                            │   │
│  │ ✅ 准备就绪                                              │   │
│  └──────────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  第7步：应用启动完成                                             │
│  ✅ 所有模块初始化完成                                           │
│  ✅ 数据库连接成功                                               │
│  ✅ 应用监听端口 3000                                            │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔍 详细步骤解析

### 第1步：YAML 配置加载

**文件结构：**
```
project/
├── config.yaml                    # 主配置
├── config.development.yaml        # 开发环境配置
├── config.production.yaml         # 生产环境配置
└── src/
    └── common/config/
        └── yaml-config.loader.ts  # 加载器
```

**config.yaml (主配置)：**
```yaml
app:
  name: "nest-mysql-mikro"
  port: 3000
  version: "1.0.0"

database:
  host: "localhost"
  port: 3306
  username: "root"
  password: "password"
  database: "nest_mikroorm"

log:
  level: "info"
  dir: "./logs"
```

**config.development.yaml (开发环境覆盖)：**
```yaml
app:
  port: 3000

database:
  host: "localhost"
  password: "dev_password"

log:
  level: "debug"
```

**加载过程：**
```typescript
// 1. 读取主配置
const mainConfig = {
  app: { name: "nest-mysql-mikro", port: 3000, version: "1.0.0" },
  database: { host: "localhost", port: 3306, username: "root", password: "password", database: "nest_mikroorm" },
  log: { level: "info", dir: "./logs" }
}

// 2. 读取环境配置
const envConfig = {
  app: { port: 3000 },
  database: { host: "localhost", password: "dev_password" },
  log: { level: "debug" }
}

// 3. 合并（环境配置覆盖主配置）
const finalConfig = {
  ...mainConfig,
  ...envConfig,
  nodeEnv: "development"
}

// 结果：
{
  app: { name: "nest-mysql-mikro", port: 3000, version: "1.0.0" },
  database: { host: "localhost", port: 3306, username: "root", password: "dev_password", database: "nest_mikroorm" },
  log: { level: "debug", dir: "./logs" },
  nodeEnv: "development"
}
```

---

### 第2步：ConfigModule 注册

**app.module.ts：**
```typescript
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,           // 👈 全局可用
      load: [yamlConfigLoader]  // 👈 使用 YAML 加载器
    }),
    // ... 其他模块
  ]
})
export class AppModule {}
```

**作用：**
- `isGlobal: true` → ConfigService 在整个应用中可用，不需要在每个模块中导入
- `load: [yamlConfigLoader]` → 执行 yamlConfigLoader 函数，将配置加载到 NestJS DI 容器

**DI 容器中的状态：**
```
DI 容器
├── ConfigService (已注册)
│   └── 内部存储的配置数据
│       ├── app.name: "nest-mysql-mikro"
│       ├── app.port: 3000
│       ├── database.host: "localhost"
│       ├── database.port: 3306
│       ├── database.username: "root"
│       ├── database.password: "dev_password"
│       ├── database.database: "nest_mikroorm"
│       └── ...
```

---

### 第3步：SharedModule 创建 AppConfigService

**shared.module.ts：**
```typescript
@Module({
  providers: [AppConfigService],
  exports: [AppConfigService]  // 👈 导出给其他模块使用
})
export class SharedModule {}
```

**DI 容器中的状态：**
```
DI 容器
├── ConfigService
├── AppConfigService (已创建)
│   └── 构造函数注入 ConfigService
│       └── 现在可以访问配置数据
```

---

### 第4步：AppConfigService 读取配置

**app-config.service.ts：**
```typescript
@Injectable()
export class AppConfigService {
  constructor(private configService: ConfigService) {}

  get databaseConfig() {
    return {
      host: this.get("database.host"),           // "localhost"
      port: this.get<number>("database.port"),   // 3306
      username: this.get("database.username"),   // "root"
      password: this.get("database.password"),   // "dev_password"
      database: this.get("database.database")    // "nest_mikroorm"
    }
  }

  private get<T = string>(key: string): T {
    const value = this.configService.get<T>(key);
    if (isEmpty(value)) {
      throw new Error(`配置项 ${key} 未设置或为空`);
    }
    return value as T;
  }
}
```

**执行流程：**
```
调用 this.get("database.host")
  ↓
调用 this.configService.get<T>("database.host")
  ↓
ConfigService 在内部存储中查找 "database.host"
  ↓
返回 "localhost"
  ↓
验证不为空
  ↓
返回值
```

---

### 第5步：MikroOrmModule 使用配置

**app.module.ts：**
```typescript
@Module({
  imports: [
    ConfigModule.forRoot({...}),
    MikroOrmModule.forRootAsync({
      driver: MySqlDriver as any,
      imports: [SharedModule],           // 👈 导入 SharedModule
      inject: [AppConfigService],        // 👈 注入 AppConfigService
      useFactory: (configService: AppConfigService) => 
        configService.mikroOrmConfig     // 👈 调用 getter 获取配置
    }),
    // ...
  ]
})
export class AppModule {}
```

**DI 容器的依赖注入过程：**
```
NestJS 看到 MikroOrmModule.forRootAsync()
  ↓
看到 inject: [AppConfigService]
  ↓
从 DI 容器中查找 AppConfigService
  ↓
找到 AppConfigService 实例
  ↓
调用 useFactory 函数，传入 AppConfigService
  ↓
useFactory 调用 configService.mikroOrmConfig
  ↓
AppConfigService.mikroOrmConfig getter 执行
  ↓
读取所有配置值
  ↓
返回完整的 MikroORM 配置对象
  ↓
MikroOrmModule 使用这个配置初始化
```

---

### 第6步：MikroORM 初始化

**configService.mikroOrmConfig 返回的配置：**
```typescript
{
  host: "localhost",
  port: 3306,
  user: "root",
  password: "dev_password",
  dbName: "nest_mikroorm",
  entities: [join(__dirname, "../../entities/**/*.entity{.ts,.js}")],
  entitiesTs: [join(__dirname, "../../entities/**/*.entity.ts")],
  metadataProvider: ReflectMetadataProvider,
  migrations: {
    path: join(__dirname, "../../../migrations"),
    pathTs: join(__dirname, "../../../migrations"),
  },
  debug: true,  // isDevelopment = true
  highlighter: new SqlHighlighter(),
  schemaGenerator: {
    disableForeignKeys: true,
    createForeignKeyConstraints: false,
  }
}
```

**MikroORM 使用这个配置：**
```
✅ 连接到 MySQL (localhost:3306)
✅ 使用用户名 "root" 和密码 "dev_password"
✅ 选择数据库 "nest_mikroorm"
✅ 发现实体文件
✅ 使用 ReflectMetadataProvider 读取元数据
✅ 准备迁移工具
✅ 启用 SQL 高亮显示
✅ 禁用外键约束
```

---

## 🎯 关键概念

### 1. **ConfigService 是什么？**

```typescript
// NestJS 提供的内置服务
// 用来存储和访问配置值

// 使用方式：
constructor(private configService: ConfigService) {}

// 获取配置：
const value = this.configService.get<string>("database.host");
```

### 2. **为什么需要 AppConfigService？**

```typescript
// ❌ 直接使用 ConfigService（不推荐）
constructor(private configService: ConfigService) {}

get databaseConfig() {
  return {
    host: this.configService.get("database.host"),
    port: this.configService.get("database.port"),
    // ... 重复代码
  }
}

// ✅ 使用 AppConfigService（推荐）
constructor(private appConfig: AppConfigService) {}

get databaseConfig() {
  return this.appConfig.databaseConfig;  // 一行代码
}
```

**优点：**
- 集中管理配置
- 类型安全
- 验证必填项
- 代码复用

### 3. **依赖注入链**

```
ConfigModule.forRoot()
  ↓ 注册 ConfigService
  ↓
SharedModule
  ↓ 创建 AppConfigService
  ↓ 注入 ConfigService
  ↓
MikroOrmModule.forRootAsync()
  ↓ 注入 AppConfigService
  ↓ 调用 useFactory
  ↓ 获取配置
  ↓
MikroORM 初始化
```

---

## 📝 总结

| 步骤 | 组件 | 作用 |
|------|------|------|
| 1 | yamlConfigLoader | 读取 YAML 文件，合并配置 |
| 2 | ConfigModule | 注册配置到 DI 容器 |
| 3 | SharedModule | 创建 AppConfigService |
| 4 | AppConfigService | 提供类型安全的配置访问 |
| 5 | MikroOrmModule | 注入 AppConfigService，获取配置 |
| 6 | MikroORM | 使用配置初始化数据库连接 |

**核心思想：** 配置 → 加载 → 注册 → 注入 → 使用
