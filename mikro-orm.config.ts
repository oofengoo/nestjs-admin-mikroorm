import { join } from "path";
// 从 MySQL 驱动包导入特定类型和配置工具
import { defineConfig } from "@mikro-orm/mysql";
import { ReflectMetadataProvider } from "@mikro-orm/decorators/legacy";
import { yamlConfigLoader } from "@/common/config/yaml-config.loader";
// 使用现有的配置加载器
const config = yamlConfigLoader() as Record<string, any>;
const dbConfig = config.database || {};
export default defineConfig({
  host: dbConfig.host || "localhost",
  port: dbConfig.port || 3306,
  user: dbConfig.username || "root",
  password: dbConfig.password || "",
  dbName: dbConfig.database || "nest_mikroorm",
  entities: [join(__dirname, "./src/entities/**/*.entity{.ts,.js}")],
  entitiesTs: [join(__dirname, "./src/entities/**/*.entity.ts")],
  metadataProvider: ReflectMetadataProvider,
  migrations: {
    path: join(__dirname, "./migrations"),
    pathTs: join(__dirname, "./migrations"),
  },
  schemaGenerator: {
    disableForeignKeys: true,
    createForeignKeyConstraints: false,
  },
});
