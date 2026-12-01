# iKey Task Management System

A modern, full-stack multi-tenant task management application built with NestJS, Prisma, SQLite, and Angular.

## 🏗️ Architecture

### Backend (NestJS + Prisma)
- **Framework**: NestJS (Node.js)
- **ORM**: Prisma
- **Database**: SQLite (easily switchable to PostgreSQL, MySQL, or MSSQL)
- **Authentication**: JWT-based authentication
- **Architecture**: Clean, modular architecture with separation of concerns

### Frontend (Angular)
- **Framework**: Angular 17+ (Standalone Components)
- **Architecture**: Feature-based modular architecture
- **State Management**: Signals (Angular's built-in reactivity)
- **Styling**: Custom SCSS with modern design system

## 📁 Project Structure

```
ikey-task/
├── backend-prisma/           # NestJS Backend
│   ├── prisma/               # Database schema and migrations
│   │   └── schema.prisma     # Multi-tenant database schema
│   ├── src/
│   │   ├── core/             # Core services (Prisma, etc.)
│   │   ├── common/           # Shared utilities, guards, decorators
│   │   ├── modules/          # Feature modules
│   │   │   ├── auth/         # Authentication module
│   │   │   ├── tenants/      # Tenant management
│   │   │   ├── users/        # User management
│   │   │   ├── projects/     # Project management
│   │   │   └── tasks/        # Task management
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── .env.example
│   └── package.json
│
└── frontend-angular/         # Angular Frontend
    ├── src/
    │   ├── app/
    │   │   ├── core/         # Core services, guards, interceptors
    │   │   │   ├── services/
    │   │   │   ├── guards/
    │   │   │   └── interceptors/
    │   │   ├── features/     # Feature modules
    │   │   │   ├── auth/     # Login, Register
    │   │   │   ├── layout/   # Dashboard, Navigation
    │   │   │   ├── projects/ # Project management
    │   │   │   └── tasks/    # Task management
    │   │   └── shared/       # Shared components
    │   ├── environments/
    │   └── styles.scss
    └── package.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend-prisma
```

2. Install dependencies:
```bash
npm install
```

3. Copy the environment file:
```bash
cp .env.example .env
```

4. Generate Prisma client:
```bash
npm run prisma:generate
```

5. Run database migrations:
```bash
npm run prisma:migrate
```

6. Start the development server:
```bash
npm run start:dev
```

The backend will be available at `http://localhost:3000/api`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend-angular
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The frontend will be available at `http://localhost:4200`

## 🗄️ Database Configuration

### Current Setup (SQLite)
The application is configured to use SQLite by default for easy development.

### Switching to PostgreSQL
1. Update `backend-prisma/prisma/schema.prisma`:
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

2. Update your `.env` file:
```
DATABASE_URL="postgresql://user:password@localhost:5432/ikey_task?schema=public"
```

3. Run migrations:
```bash
npm run prisma:migrate
```

### Switching to MySQL
1. Update `backend-prisma/prisma/schema.prisma`:
```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

2. Update your `.env` file:
```
DATABASE_URL="mysql://user:password@localhost:3306/ikey_task"
```

### Switching to MSSQL
1. Update `backend-prisma/prisma/schema.prisma`:
```prisma
datasource db {
  provider = "sqlserver"
  url      = env("DATABASE_URL")
}
```

2. Update your `.env` file:
```
DATABASE_URL="sqlserver://localhost:1433;database=ikey_task;user=sa;password=YourPassword;trustServerCertificate=true"
```

## 🔐 Multi-Tenant Architecture

This application implements a **multi-tenant architecture** where multiple companies/organizations can use the same application with complete data isolation.

### Key Features:
- **Tenant Isolation**: Every database query automatically filters by `tenantId`
- **Secure by Design**: JWT tokens include tenant information
- **Easy Onboarding**: New tenants can be registered via API
- **Flexible**: Each tenant can have different subscription tiers and limits

### Database Schema

The schema includes 12 tables organized in phases:

**Phase 1: Project Setup**
- `tenants` - Company information
- `users` - Users per tenant
- `projects` - Projects per tenant
- `project_team_leads` - Team lead assignments
- `project_developers` - Developer assignments

**Phase 2: Task Management**
- `tasks` - Tasks per tenant
- `task_blockers` - Task dependencies
- `task_comments` - Task comments

**Phase 3: Sprints & Milestones**
- `sprints` - Sprint management
- `sprint_tasks` - Task-sprint relationships

**Phase 4: Time Tracking & Reports**
- `time_logs` - Time tracking
- `task_history` - Audit trail

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/register-tenant` - Register new tenant
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Projects
- `GET /api/projects` - Get all projects (tenant-filtered)
- `POST /api/projects` - Create project
- `GET /api/projects/:id` - Get project details
- `PATCH /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Tasks
- `GET /api/tasks` - Get all tasks (tenant-filtered)
- `POST /api/tasks` - Create task
- `GET /api/tasks/:id` - Get task details
- `PATCH /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task
- `POST /api/tasks/:id/comments` - Add comment to task

### Users
- `GET /api/users` - Get all users (tenant-filtered)
- `POST /api/users` - Create user
- `GET /api/users/:id` - Get user details
- `PATCH /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

## 🎨 Features

### Backend Features
- ✅ Multi-tenant architecture with data isolation
- ✅ JWT-based authentication
- ✅ Role-based access control
- ✅ Clean, modular architecture
- ✅ Database-agnostic (Prisma ORM)
- ✅ Type-safe with TypeScript
- ✅ RESTful API design
- ✅ Input validation with class-validator
- ✅ Error handling

### Frontend Features
- ✅ Modern Angular with Standalone Components
- ✅ Signals for reactive state management
- ✅ Clean, feature-based architecture
- ✅ Responsive design
- ✅ JWT token management
- ✅ HTTP interceptors for authentication
- ✅ Route guards for protected routes
- ✅ Modern UI with custom design system
- ✅ Form validation

## 🧪 Testing

### Backend Testing
```bash
cd backend-prisma
npm test              # Run unit tests
npm run test:watch    # Run tests in watch mode
npm run test:cov      # Run tests with coverage
```

### Frontend Testing
```bash
cd frontend-angular
npm test              # Run tests
```

## 📦 Production Build

### Backend
```bash
cd backend-prisma
npm run build
npm run start:prod
```

### Frontend
```bash
cd frontend-angular
npm run build
# Build output will be in dist/ directory
```

## 🛠️ Development Tools

### Prisma Studio
View and edit your database with Prisma's GUI:
```bash
cd backend-prisma
npm run prisma:studio
```

## 📝 Environment Variables

### Backend (.env)
```env
DATABASE_URL=           # Database connection string
PORT=3000              # Server port
NODE_ENV=development   # Environment
JWT_SECRET=            # JWT secret key
JWT_EXPIRES_IN=24h     # Token expiration
CORS_ORIGIN=           # Frontend URL for CORS
```

### Frontend (environment.ts)
```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api'
};
```

## 🤝 Contributing

1. Follow the existing code structure
2. Use meaningful commit messages
3. Write tests for new features
4. Update documentation as needed

## 📄 License

This project is licensed under the MIT License.

## 🔗 Resources

- [NestJS Documentation](https://docs.nestjs.com/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [Angular Documentation](https://angular.io/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

## 💡 Tips

1. **First Time Setup**: Register a new tenant first, then create users for that tenant
2. **Development**: Use Prisma Studio to view and manage database data
3. **Database Switch**: The application is designed to easily switch between SQLite, PostgreSQL, MySQL, and MSSQL
4. **Security**: Always change the JWT_SECRET in production
5. **Multi-tenancy**: Every user must belong to a tenant; tenant isolation is automatic

---

Built with ❤️ using NestJS, Prisma, and Angular
