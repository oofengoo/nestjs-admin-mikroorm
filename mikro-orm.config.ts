import { defineConfig } from "@mikro-orm/mysql";
import { join } from "path";
import { yamlConfigLoader } from "@/common/config/yaml-config.loader";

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
  migrations: {
    path: join(__dirname, "./migrations"),
    pathTs: join(__dirname, "./migrations"),
  },
  schemaGenerator: {
    disableForeignKeys: true,
    createForeignKeyConstraints: false,
  },
});
