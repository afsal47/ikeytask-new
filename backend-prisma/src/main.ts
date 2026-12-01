import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import * as os from 'os';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { PrismaService } from './core/prisma/prisma.service';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  
  // Validate environment variables
  const requiredEnvVars = ['DATABASE_URL', 'JWT_SECRET'];
  const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);
  
  if (missingVars.length > 0) {
    logger.error(`Missing required environment variables: ${missingVars.join(', ')}`);
    process.exit(1);
  }

  // Validate CORS_ORIGIN in production
  if (process.env.NODE_ENV === 'production' && !process.env.CORS_ORIGIN) {
    logger.error('CORS_ORIGIN is required in production environment');
    process.exit(1);
  }

  const app = await NestFactory.create(AppModule);
  
  const isDev = process.env.NODE_ENV !== 'production';

  // Enable CORS
  app.enableCors({
    origin: isDev
      ? /^http:\/\/localhost:\d+$/
      : process.env.CORS_ORIGIN || 'http://localhost:4200',
    credentials: true,
  });
  
  // Enable global validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: false, // Allow extra fields to prevent blocking
    transformOptions: {
      enableImplicitConversion: true, // Automatically convert types
    },
    stopAtFirstError: false, // Don't stop at first error
  }));
  
  // Enable class-transformer serialization
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  
  // Global API prefix
  app.setGlobalPrefix('api');
  
  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('iKey Task Management API')
    .setDescription('Multi-tenant task management system API documentation')
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management')
    .addTag('projects', 'Project management')
    .addTag('tasks', 'Task management')
    .addTag('workspaces', 'Workspace management')
    .addTag('sprints', 'Sprint management')
    .addTag('shifts', 'Shift management')
    .addTag('todos', 'Todo management')
    .addTag('types', 'Type management')
    .addTag('roles', 'Role and permissions management')
    .addTag('reports', 'Reports and analytics')
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
  
  const port = process.env.PORT || 3000;
  const host = '0.0.0.0'; // Listen on all network interfaces
  
  await app.listen(port, host);
  
  // Get local network IP address for easier access
  const networkInterfaces = os.networkInterfaces();
  let localIp = 'localhost';
  
  // Find the first non-internal IPv4 address
  for (const interfaceName of Object.keys(networkInterfaces)) {
    const addresses = networkInterfaces[interfaceName];
    for (const address of addresses) {
      if (address.family === 'IPv4' && !address.internal) {
        localIp = address.address;
        break;
      }
    }
    if (localIp !== 'localhost') break;
  }
  
  logger.log(`Application is running on:`);
  logger.log(`  Local:   http://localhost:${port}/api`);
  logger.log(`  Network: http://${localIp}:${port}/api`);
  logger.log(`Swagger documentation:`);
  logger.log(`  Local:   http://localhost:${port}/api/docs`);
  logger.log(`  Network: http://${localIp}:${port}/api/docs`);
  logger.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Graceful shutdown handlers
  // Prisma will automatically disconnect via onModuleDestroy when app closes
  process.on('SIGTERM', async () => {
    logger.log('SIGTERM signal received: closing HTTP server');
    await app.close();
  });
  
  process.on('SIGINT', async () => {
    logger.log('SIGINT signal received: closing HTTP server');
    await app.close();
  });
}

bootstrap().catch((error) => {
  const logger = new Logger('Bootstrap');
  logger.error('Failed to start application', error);
  process.exit(1);
});
