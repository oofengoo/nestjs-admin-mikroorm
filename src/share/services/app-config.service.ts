import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { defineConfig } from "@mikro-orm/mysql";
import { SqlHighlighter } from "@mikro-orm/sql-highlighter";
import { join } from "path";
import { isEmpty } from "@/utils/validation";

@Injectable()
export class AppConfigService {
  constructor(private configService: ConfigService) {}

  get nodeEnv(): string {
    return this.getOptional("NODE_ENV", "development") || "development";
  }

  get isDevelopment(): boolean {
    return this.nodeEnv === "development";
  }

  get isProduction(): boolean {
    return this.nodeEnv === "production";
  }

  get appConfig() {
    return {
      name: this.get("app.name"),
      port: this.get<number>("app.port"),
      version: this.get("app.version"),
      description: this.get("app.description"),
    };
  }

  get logConfig() {
    return {
      level: this.get("log.level"),
      dir: this.get("log.dir"),
      maxLogSize: this.get("log.maxLogSize"),
      backups: this.get<number>("log.backups"),
      compress: this.get<boolean>("log.compress"),
      daysToKeep: this.get<number>("log.daysToKeep"),
    };
  }

  get databaseConfig() {
    return {
      host: this.get("database.host"),
      port: this.get<number>("database.port"),
      username: this.get("database.username"),
      password: this.get("database.password"),
      database: this.get("database.database"),
    };
  }

  get redisConfig() {
    return {
      host: this.get("redis.host"),
      port: this.get<number>("redis.port"),
      password: this.getOptional("redis.password"),
    };
  }

  get jwtConfig() {
    return {
      secret: this.get("jwt.secret"),
      expiresIn: this.get("jwt.expiresIn"),
    };
  }

  get mikroOrmConfig() {
    return defineConfig({
      host: this.databaseConfig.host,
      port: this.databaseConfig.port,
      user: this.databaseConfig.username,
      password: this.databaseConfig.password,
      dbName: this.databaseConfig.database,
      entities: [join(__dirname, "../../entities/**/*.entity{.ts,.js}")],
      entitiesTs: [join(__dirname, "../../entities/**/*.entity.ts")],
      migrations: {
        path: join(__dirname, "../../../migrations"),
        pathTs: join(__dirname, "../../../migrations"),
      },
      debug: !this.isProduction,
      highlighter: new SqlHighlighter(),
      schemaGenerator: {
        disableForeignKeys: true,
        createForeignKeyConstraints: false,
      },
    }) as any;
  }

  private get<T = string>(key: string): T {
    const value = this.configService.get<T>(key);
    if (isEmpty(value)) {
      throw new Error(`Config key ${key} is missing or empty`);
    }
    return value as T;
  }

  private getOptional<T = string>(key: string, defaultValue?: T): T | undefined {
    const value = this.configService.get<T>(key);
    return isEmpty(value) ? defaultValue : value;
  }
}
