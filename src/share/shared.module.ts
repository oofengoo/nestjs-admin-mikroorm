import { Global, Module } from "@nestjs/common";
import { AppConfigService } from "./services/app-config.service";
import { LoggerService } from "./services/logger.service";

@Global()
@Module({
  imports: [],
  providers: [AppConfigService, LoggerService],
  exports: [AppConfigService, LoggerService],
})
export class SharedModule {}
