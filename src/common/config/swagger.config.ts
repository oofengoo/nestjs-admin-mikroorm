import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { apiReference } from "@scalar/nestjs-api-reference";
import { AppConfigService } from "@/share/services/app-config.service";

export function setupSwagger(app: INestApplication) {
  const configService = app.get(AppConfigService);
  const appConfig = configService.appConfig;
  const title = `${appConfig.name} API`;

  const config = new DocumentBuilder()
    .setTitle(title)
    .setDescription(appConfig.description)
    .setVersion(appConfig.version)
    .addBearerAuth(
      {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
      "bearer"
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);

  SwaggerModule.setup("api-docs", app, document, {
    customSiteTitle: `${title} - Swagger`,
    jsonDocumentUrl: "openapi.json",
    yamlDocumentUrl: "openapi.yaml",
  });

  app.use(
    "/reference",
    apiReference({
      content: document,
    })
  );
}
