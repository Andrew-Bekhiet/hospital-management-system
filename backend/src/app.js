import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { buildOpenApiSpec } from "./docs/openapi.js";
import { createAppointmentsController } from "./features/appointments/appointments.controller.js";
import { createAppointmentsRepository } from "./features/appointments/appointments.repository.js";
import { createAppointmentsRouter } from "./features/appointments/appointments.routes.js";
import { createAppointmentsService } from "./features/appointments/appointments.service.js";
import { createDepartmentsController } from "./features/departments/departments.controller.js";
import { createDepartmentsRepository } from "./features/departments/departments.repository.js";
import { createDepartmentsRouter } from "./features/departments/departments.routes.js";
import { createDepartmentsService } from "./features/departments/departments.service.js";
import { createClinicalController } from "./features/clinical/clinical.controller.js";
import { createClinicalRepository } from "./features/clinical/clinical.repository.js";
import { createClinicalRouter } from "./features/clinical/clinical.routes.js";
import { createClinicalService } from "./features/clinical/clinical.service.js";
import { createLabService } from "./features/clinical/lab.service.js";
import { createDoctorsController } from "./features/doctors/doctors.controller.js";
import { createDoctorsRepository } from "./features/doctors/doctors.repository.js";
import { createDoctorsRouter } from "./features/doctors/doctors.routes.js";
import { createDoctorsService } from "./features/doctors/doctors.service.js";
import { createPatientsController } from "./features/patients/patients.controller.js";
import { createPatientsRepository } from "./features/patients/patients.repository.js";
import { createPatientsRouter } from "./features/patients/patients.routes.js";
import { createPatientsService } from "./features/patients/patients.service.js";
import { createQueueController } from "./features/queue/queue.controller.js";
import { createQueueRepository } from "./features/queue/queue.repository.js";
import { createQueueRouter } from "./features/queue/queue.routes.js";
import { createQueueService } from "./features/queue/queue.service.js";
import {
  createAuthenticateMiddleware,
  createAuthenticateTokenOnly,
  createDevTokenVerifier,
} from "./middleware/authenticate.js";
import { AppError, errorHandler } from "./middleware/error_handler.js";
import { DEFAULT_TIMEZONE } from "./utils/cairo_time.js";

export function createApp({
  db,
  storage,
  verifyToken = createDevTokenVerifier(),
  timeZone = DEFAULT_TIMEZONE,
}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  const openApiSpec = buildOpenApiSpec();
  app.get("/api/openapi.json", (_req, res) => res.json(openApiSpec));
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use("/api/v1/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  const authenticate = createAuthenticateMiddleware({ db, verifyToken });
  const authenticateTokenOnly = createAuthenticateTokenOnly({ verifyToken });

  const appointmentsRepo = createAppointmentsRepository(db);
  const queueRepo = createQueueRepository(db);
  const patientsRepo = createPatientsRepository(db);
  const departmentsRepo = createDepartmentsRepository(db);
  const doctorsRepo = createDoctorsRepository(db);
  const clinicalRepo = createClinicalRepository(db);

  const appointmentsService = createAppointmentsService({
    db,
    repo: appointmentsRepo,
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
  const clinicalService = createClinicalService({
    db,
    repo: clinicalRepo,
    patientsRepo,
    storage,
    timeZone,
  });
  const labService = createLabService({
    db,
    repo: clinicalRepo,
    patientsRepo,
    storage,
    timeZone,
  });

  const v1 = express.Router();
  v1.get("/health", (_req, res) => res.json({ status: "ok" }));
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
    createClinicalRouter({
      authenticate,
      controller: createClinicalController({
        ...clinicalService,
        ...labService,
      }),
    }),
  );

  app.use("/api/v1", v1);
  app.use((_req, _res, next) => next(new AppError(404, "Endpoint not found.")));
  app.use(errorHandler);

  return app;
}
