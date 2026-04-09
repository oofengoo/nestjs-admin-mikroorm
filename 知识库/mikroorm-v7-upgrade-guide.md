# MikroORM v6 到 v7 升级指南

## 📋 升级概览

本文档记录了从 MikroORM v6 升级到 v7 的完整过程，包括所有必要的更改和遇到的问题解决方案。

---

## 🔄 升级步骤

### 1. 更新依赖版本

**package.json 变更：**

```json
{
  "dependencies": {
    "@mikro-orm/core": "^7.0.2",
    "@mikro-orm/mysql": "^7.0.2",
    "@mikro-orm/nestjs": "^7.0.1",
    "@mikro-orm/reflection": "^7.0.2",
    "@mikro-orm/decorators": "^7.0.2"
  },
  "devDependencies": {
    "@mikro-orm/cli": "^7.0.2",
    "@mikro-orm/migrations": "^7.0.2"
  }
}
```

**升级命令：**
```bash
pnpm update @mikro-orm/core@^7.0.2 @mikro-orm/mysql@^7.0.2 @mikro-orm/nestjs@^7.0.1 @mikro-orm/reflection@^7.0.2 @mikro-orm/decorators@^7.0.2 @mikro-orm/cli@^7.0.2 @mikro-orm/migrations@^7.0.2
```

---

### 2. 修复装饰器导入

**v7 的重大变化：** 装饰器从 `@mikro-orm/core` 移到了 `@mikro-orm/decorators/legacy`

**src/entities/base.entity.ts：**
```typescript
// ❌ v6 方式
import { PrimaryKey, Property } from '@mikro-orm/core';

// ✅ v7 方式
import { PrimaryKey, Property } from '@mikro-orm/decorators/legacy';
```

**src/entities/user.entity.ts：**
```typescript
// ❌ v6 方式
import { Entity, PrimaryKey, Property, Unique } from '@mikro-orm/core';

// ✅ v7 方式
import { Entity, PrimaryKey, Property, Unique } from '@mikro-orm/decorators/legacy';
```

---

### 3. 更新 API 方法调用

**v7 的重大变化：** `persistAndFlush()` 和 `removeAndFlush()` 方法被移除

**src/modules/system/user/user.service.ts：**
```typescript
// ❌ v6 方式
await this.em.persistAndFlush(user);

// ✅ v7 方式
await this.em.persist(user).flush();
```

**其他相关方法：**
```typescript
// ❌ v6
await this.em.removeAndFlush(entity);

// ✅ v7
await this.em.remove(entity).flush();
```

---

### 4. 配置 ReflectMetadataProvider

**v7 的重大变化：** 使用 `forRootAsync` 时，metadata provider 不再自动检测

**mikro-orm.config.ts：**
```typescript
import { ReflectMetadataProvider } from '@mikro-orm/decorators/legacy';

export default {
  // ... 其他配置
  metadataProvider: ReflectMetadataProvider,
  // ...
} as Parameters<typeof defineConfig>[0];
```

**src/share/services/app-config.service.ts：**
```typescript
import { ReflectMetadataProvider } from '@mikro-orm/decorators/legacy';

@Injectable()
export class AppConfigService {
  get mikroOrmConfig() {
    return {
      // ... 其他配置
      metadataProvider: ReflectMetadataProvider,
      // ...
    };
  }
}
```

**为什么需要？**
- v7 中，当使用 `forRootAsync` 和 `useFactory` 时，MikroORM 无法自动检测 metadata provider
- 必须显式指定 `ReflectMetadataProvider`
- 否则 MikroORM 无法识别实体，应用启动失败

---

### 5. 修复 TypeScript 配置

**tsconfig.json：**
```json
{
  "compilerOptions": {
    "moduleResolution": "node10",
    // ... 其他选项
  }
}
```

**为什么需要？**
- v7 使用了 package.json 的 exports map
- `moduleResolution: "node10"` 能正确解析这些 exports
- 其他选项（如 `"bundler"`）可能导致模块解析问题

---

### 6. 解决 NestJS 依赖注入问题

**问题：** `Nest can't resolve dependencies of the UserService`

**原因：** `@mikro-orm/nestjs@7.0.1` 的类型定义与 `MySqlDriver` 不兼容

**解决方案：** 在 `src/app.module.ts` 中添加 `driver` 选项

```typescript
import { MySqlDriver } from '@mikro-orm/mysql';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [yamlConfigLoader],
    }),
    MikroOrmModule.forRootAsync({
      driver: MySqlDriver as any,  // 👈 添加这一行
      imports: [SharedModule],
      inject: [AppConfigService],
      useFactory: (configService: AppConfigService) =>
        configService.mikroOrmConfig,
    }),
    // ... 其他模块
  ],
})
export class AppModule {}
```

**为什么使用 `as any`？**
- `@mikro-orm/nestjs@7.0.1` 期望 `IDatabaseDriver<Connection>` 类型
- `MySqlDriver` 返回更具体的 `SqlSchemaGenerator` 类型
- TypeScript 认为这两个类型不兼容，即使它们在运行时工作正常
- 这是官方推荐的解决方案（参考 PR #204）

---

## 🐛 常见问题和解决方案

### 问题 1：装饰器无法识别

**错误信息：**
```
Error: Cannot find metadata for entity
```

**解决方案：**
1. 检查装饰器导入是否来自 `@mikro-orm/decorators/legacy`
2. 确保 `metadataProvider: ReflectMetadataProvider` 已配置
3. 确保 `reflect-metadata` 已安装

---

### 问题 2：persistAndFlush 方法不存在

**错误信息：**
```
TypeError: em.persistAndFlush is not a function
```

**解决方案：**
- 将 `em.persistAndFlush(entity)` 改为 `em.persist(entity).flush()`
- 将 `em.removeAndFlush(entity)` 改为 `em.remove(entity).flush()`

---

### 问题 3：NestJS 无法解析 SqlEntityManager

**错误信息：**
```
Nest can't resolve dependencies of the UserService (?).
Please make sure that the argument SqlEntityManager at index [0] is available in the UserModule context.
```

**解决方案：**
1. 在 `MikroOrmModule.forRootAsync()` 中添加 `driver: MySqlDriver as any`
2. 确保 `SharedModule` 已导入
3. 确保 `AppConfigService` 已注入

---

### 问题 4：模块解析失败

**错误信息：**
```
Cannot find module '@mikro-orm/mysql'
```

**解决方案：**
- 更新 `tsconfig.json` 中的 `moduleResolution` 为 `"node10"`

---

## 📊 v6 vs v7 对比

| 功能 | v6 | v7 |
|------|----|----|
| 装饰器导入 | `@mikro-orm/core` | `@mikro-orm/decorators/legacy` |
| persistAndFlush | ✅ 支持 | ❌ 移除 |
| persist().flush() | ✅ 支持 | ✅ 支持 |
| Metadata 自动检测 | ✅ 自动 | ❌ 需手动配置 |
| forRootAsync | ✅ 支持 | ✅ 支持（需配置 driver） |
| TypeScript 5.7+ | ✅ 支持 | ✅ 支持 |

---

## ✅ 升级检查清单

- [ ] 更新所有 `@mikro-orm/*` 包到 v7
- [ ] 更新所有实体文件的装饰器导入
- [ ] 将 `persistAndFlush()` 改为 `persist().flush()`
- [ ] 将 `removeAndFlush()` 改为 `remove().flush()`
- [ ] 在 `mikro-orm.config.ts` 中添加 `metadataProvider: ReflectMetadataProvider`
- [ ] 在 `app-config.service.ts` 中添加 `metadataProvider: ReflectMetadataProvider`
- [ ] 在 `app.module.ts` 中的 `MikroOrmModule.forRootAsync()` 添加 `driver: MySqlDriver as any`
- [ ] 更新 `tsconfig.json` 中的 `moduleResolution` 为 `"node10"`
- [ ] 运行 `npm run build` 验证编译
- [ ] 运行 `npm start:dev` 验证应用启动
- [ ] 测试数据库操作

---

## ⚠️ 重要注意事项

### 1. 装饰器选择

项目继续使用 legacy 装饰器（从 `@mikro-orm/decorators/legacy` 导入）。如果未来想使用 ES 标准装饰器，需要从 `@mikro-orm/decorators/es` 导入。

### 2. 默认加载策略

v7 的默认加载策略改为 `balanced`：
- 对 to-one 关系使用 join
- 对 to-many 关系使用单独查询

### 3. UTC 时区

v7 默认启用 `forceUtcTimezone`，datetime 列将以 UTC 存储和检索。

### 4. 变更检测

标量属性的变更检测不再自动进行，需要显式调用 `em.persist()` 来检测变更。

**示例：**
```typescript
// ❌ v6 方式（自动检测）
user.name = "New Name";
await this.em.flush();

// ✅ v7 方式（需显式调用）
user.name = "New Name";
await this.em.persist(user).flush();
```

---

## 🔗 相关资源

- [MikroORM v7 官方文档](https://mikro-orm.io/)
- [MikroORM v7 迁移指南](https://mikro-orm.io/docs/upgrading-v6-to-v7)
- [NestJS MikroORM 集成](https://docs.nestjs.com/recipes/mikroorm)

---

## 📝 升级后的文件列表

升级过程中修改的文件：

1. `package.json` - 更新依赖版本
2. `src/entities/base.entity.ts` - 更新装饰器导入
3. `src/entities/user.entity.ts` - 更新装饰器导入
4. `src/modules/system/user/user.service.ts` - 更新 API 调用
5. `mikro-orm.config.ts` - 添加 metadataProvider 配置
6. `src/share/services/app-config.service.ts` - 添加 metadataProvider 配置
7. `src/app.module.ts` - 添加 driver 选项
8. `tsconfig.json` - 更新 moduleResolution

---

## 🎯 升级结果

✅ **升级成功**
- 应用编译无错误
- 所有模块初始化成功
- 数据库连接正常
- 服务器监听端口 3000
- 所有路由正确映射
