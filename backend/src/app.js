import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { createDevAuthProvider } from "./auth/dev_provider.js";
import { buildOpenApiSpec } from "./docs/openapi.js";
import { createAppointmentsController } from "./features/appointments/appointments.controller.js";
import { createAppointmentsRepository } from "./features/appointments/appointments.repository.js";
import { createAppointmentsRouter } from "./features/appointments/appointments.routes.js";
import { createAppointmentsService } from "./features/appointments/appointments.service.js";
import { createAuthController } from "./features/auth/auth.controller.js";
import { createAuthRepository } from "./features/auth/auth.repository.js";
import { createAuthRouter } from "./features/auth/auth.routes.js";
import { createAuthService } from "./features/auth/auth.service.js";
import { createDepartmentsController } from "./features/departments/departments.controller.js";
import { createDepartmentsRepository } from "./features/departments/departments.repository.js";
import { createDepartmentsRouter } from "./features/departments/departments.routes.js";
import { createDepartmentsService } from "./features/departments/departments.service.js";
import { createDoctorsController } from "./features/doctors/doctors.controller.js";
import { createDoctorsRepository } from "./features/doctors/doctors.repository.js";
import { createDoctorsRouter } from "./features/doctors/doctors.routes.js";
import { createDoctorsService } from "./features/doctors/doctors.service.js";
import { createLabController } from "./features/lab/lab.controller.js";
import { createLabRepository } from "./features/lab/lab.repository.js";
import { createLabRouter } from "./features/lab/lab.routes.js";
import { createLabService } from "./features/lab/lab.service.js";
import { createLilyController } from "./features/LilyChat/lily.controller.js";
import { createLilyRouter } from "./features/LilyChat/lily.routes.js";
import { answerPatient } from "./features/LilyChat/lily_service.js";
import { createNotificationsController } from "./features/notifications/notifications.controller.js";
import { createNotificationsRepository } from "./features/notifications/notifications.repository.js";
import { createNotificationsRouter } from "./features/notifications/notifications.routes.js";
import { createNotificationsService } from "./features/notifications/notifications.service.js";
import { createEmployeesController } from "./features/employees/employees.controller.js";
import { createEmployeesRepository } from "./features/employees/employees.repository.js";
import { createEmployeesRouter } from "./features/employees/employees.routes.js";
import { createEmployeesService } from "./features/employees/employees.service.js";
import { createPatientsController } from "./features/patients/patients.controller.js";
import { createPatientsRepository } from "./features/patients/patients.repository.js";
import { createPatientsRouter } from "./features/patients/patients.routes.js";
import { createPatientsService } from "./features/patients/patients.service.js";
import { createRecordsController } from "./features/records/records.controller.js";
import { createRecordsRepository } from "./features/records/records.repository.js";
import { createRecordsRouter } from "./features/records/records.routes.js";
import { createRecordsService } from "./features/records/records.service.js";
import { createQueueController } from "./features/queue/queue.controller.js";
import { createQueueRepository } from "./features/queue/queue.repository.js";
import { createQueueRouter } from "./features/queue/queue.routes.js";
import { createQueueService } from "./features/queue/queue.service.js";
import { createStatisticsController } from "./features/statistics/statistics.controller.js";
import { createStatisticsRepository } from "./features/statistics/statistics.repository.js";
import { createStatisticsRouter } from "./features/statistics/statistics.routes.js";
import { createStatisticsService } from "./features/statistics/statistics.service.js";
import {
  createAuthenticateMiddleware,
  createAuthenticateTokenOnly,
} from "./middleware/authenticate.js";
import { AppError, errorHandler } from "./middleware/error_handler.js";
import { DEFAULT_TIMEZONE } from "./utils/cairo_time.js";

export function createApp({
  db,
  authProvider = createDevAuthProvider({ password: "" }),
  timeZone = DEFAULT_TIMEZONE,
  lilyService = { answerPatient },
}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const openApiSpec = buildOpenApiSpec();
  app.get("/api/openapi.json", (_req, res) => res.json(openApiSpec));
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use("/api/v1/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  const authenticate = createAuthenticateMiddleware({
    db,
    verifyToken: authProvider.verifyToken,
  });
  const authenticateTokenOnly = createAuthenticateTokenOnly({
    verifyToken: authProvider.verifyToken,
  });

  const appointmentsRepo = createAppointmentsRepository(db);
  const queueRepo = createQueueRepository(db);
  const patientsRepo = createPatientsRepository(db);
  const departmentsRepo = createDepartmentsRepository(db);
  const doctorsRepo = createDoctorsRepository(db);
  const notificationsRepo = createNotificationsRepository(db);
  const labRepo = createLabRepository(db);
  const recordsRepo = createRecordsRepository(db);
  const statisticsRepo = createStatisticsRepository(db);
  const authRepo = createAuthRepository(db);
  const employeesRepo = createEmployeesRepository(db);

  const appointmentsService = createAppointmentsService({
    db,
    repo: appointmentsRepo,
    notificationsRepo,
    timeZone,
  });
  const queueService = createQueueService({
    db,
    queueRepo,
    appointmentsRepo,
    timeZone,
  });
  const patientsService = createPatientsService({
    db,
    repo: patientsRepo,
    timeZone,
  });
  const departmentsService = createDepartmentsService({
    repo: departmentsRepo,
  });
  const doctorsService = createDoctorsService({
    repo: doctorsRepo,
    timeZone,
  });
  const notificationsService = createNotificationsService({
    repo: notificationsRepo,
  });
  const labService = createLabService({
    db,
    repo: labRepo,
    notificationsRepo,
  });
  const recordsService = createRecordsService({ repo: recordsRepo });
  const statisticsService = createStatisticsService({
    repo: statisticsRepo,
    timeZone,
  });
  const authService = createAuthService({
    repo: authRepo,
    patientsService,
    provider: authProvider,
  });
  const employeesService = createEmployeesService({
    db,
    repo: employeesRepo,
    provider: authProvider,
  });

  const v1 = express.Router();
  v1.get("/health", (_req, res) => res.json({ status: "ok" }));
  v1.use(
    createAuthRouter({
      authenticate,
      controller: createAuthController(authService),
    }),
  );
  v1.use(
    createEmployeesRouter({
      authenticate,
      controller: createEmployeesController(employeesService),
    }),
  );
  v1.use(
    createPatientsRouter({
      authenticate,
      authenticateTokenOnly,
      controller: createPatientsController(patientsService),
    }),
  );
  v1.use(
    createDepartmentsRouter({
      authenticate,
      controller: createDepartmentsController(departmentsService),
    }),
  );
  v1.use(
    createDoctorsRouter({
      authenticate,
      controller: createDoctorsController(doctorsService),
    }),
  );
  v1.use(
    createAppointmentsRouter({
      authenticate,
      controller: createAppointmentsController(appointmentsService),
    }),
  );
  v1.use(
    createQueueRouter({
      authenticate,
      controller: createQueueController(queueService),
    }),
  );
  v1.use(
    createNotificationsRouter({
      authenticate,
      controller: createNotificationsController(notificationsService),
    }),
  );
  v1.use(
    createLabRouter({
      authenticate,
      controller: createLabController(labService),
    }),
  );
  v1.use(
    createRecordsRouter({
      authenticate,
      controller: createRecordsController(recordsService),
    }),
  );
  v1.use(
    createLilyRouter({
      authenticate,
      controller: createLilyController(lilyService),
    }),
  );
  v1.use(
    createStatisticsRouter({
      authenticate,
      controller: createStatisticsController(statisticsService),
    }),
  );

  app.use("/api/v1", v1);
  app.use((_req, _res, next) => next(new AppError(404, "Endpoint not found.")));
  app.use(errorHandler);

  return app;
}
