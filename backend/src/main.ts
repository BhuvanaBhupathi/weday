import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cookieParser = require('cookie-parser');
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log', 'debug'],
  });

  const configService = app.get(ConfigService);
  const frontendUrl = configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
  const port = configService.get<number>('PORT', 4000);
  const isDev = configService.get<string>('NODE_ENV') !== 'production';

  // Security
  app.use(helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: isDev
      ? false
      : {
          directives: {
            defaultSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'", frontendUrl, 'https://api.github.com'],
          },
        },
  }));
  app.use(cookieParser());

  // Origin / CSRF validation for cookie-authenticated mutations in production
  const allowedOrigin = (() => {
    try {
      return new URL(frontendUrl).origin;
    } catch {
      return frontendUrl;
    }
  })();

  if (!isDev) {
    app.use((req: any, res: any, next: any) => {
      const method = (req.method || 'GET').toUpperCase();
      const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);
      const hasCookieAuth = Boolean(req.cookies?.friday_token);
      const isPublicException =
        req.path?.startsWith('/api/github/webhooks') ||
        req.path?.startsWith('/api/public/') ||
        req.path?.startsWith('/api/auth/');

      if (isMutation && hasCookieAuth && !isPublicException) {
        const originHeader = req.headers?.origin || req.headers?.referer;
        if (originHeader) {
          try {
            const reqOrigin = new URL(originHeader).origin;
            if (reqOrigin !== allowedOrigin) {
              return res.status(403).json({ statusCode: 403, message: 'Cross-site request blocked' });
            }
          } catch {
            return res.status(403).json({ statusCode: 403, message: 'Invalid request origin' });
          }
        }
      }
      next();
    });
  }

  // CORS — allow local frontend ports in dev, restrict to frontend origin in production
  app.enableCors({
    origin: isDev
      ? [frontendUrl, 'http://localhost:3000', 'http://localhost:3001']
      : frontendUrl,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  });

  // Global pipes — validate & transform all request DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Strip unknown properties
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Global exception filter — never expose stack traces
  app.useGlobalFilters(new HttpExceptionFilter());

  // Global logging interceptor
  app.useGlobalInterceptors(new LoggingInterceptor());

  // API prefix
  app.setGlobalPrefix('api', { exclude: ['health', '', 'api/auth/github/callback'] });

  // Swagger documentation (development only)
  if (configService.get<string>('NODE_ENV') !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('WEday API')
      .setDescription('WEday — Collaborative Software Development Workspace(week end day) API')
      .setVersion('0.1.0')
      .addBearerAuth()
      .addCookieAuth('friday_token')
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(port);
  console.log(`🚀 WEday backend running on http://localhost:${port}`);
  console.log(`📚 Swagger docs: http://localhost:${port}/api/docs`);
}

bootstrap();
