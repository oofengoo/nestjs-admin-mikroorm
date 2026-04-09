import { readFileSync, existsSync } from "fs";
import { join } from "path";
import * as yaml from "js-yaml";
import { ConfigFactory } from "@nestjs/config";
const YAML_CONFIG_FILENAME = "config";
const cwd = process.cwd();
// 环境特定配置文件路径（如 YAML_CONFIG_FILENAME.development.yaml）
const getEnvConfigPath = (env: string) =>
  join(process.cwd(), `${YAML_CONFIG_FILENAME}.${env}.yaml`);

export const yamlConfigLoader: ConfigFactory = () => {
  let mainConfig: Record<string, any> = {};
  const commonCfgPath = join(cwd, `${YAML_CONFIG_FILENAME}.yaml`);
  if (existsSync(commonCfgPath)) {
    mainConfig = yaml.load(readFileSync(commonCfgPath, "utf8")) as Record<string, any>;
  }
  // 获取当前环境（默认 development）
  const env = process.env.NODE_ENV || "development";
  const envConfigPath = getEnvConfigPath(env);

  // 检查环境配置文件是否存在
  if (existsSync(envConfigPath)) {
    // 存在则加载并合并（环境配置覆盖主配置）
    const envConfig = yaml.load(readFileSync(envConfigPath, "utf8")) as Record<string, any>;
    return {
      ...mainConfig,
      ...envConfig,
      nodeEnv: env,
    };
  } else {
    // 不存在则仅使用主配置
    return {
      ...mainConfig,
      nodeEnv: env,
    };
  }
};
