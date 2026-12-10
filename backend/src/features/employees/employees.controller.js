import { asyncHandler } from "../../middleware/error_handler.js";
import { parsePositiveInt } from "../../utils/validation.js";

export function createEmployeesController(service) {
  return {
    list: asyncHandler(async (req, res) => {
      res.json(await service.listEmployees(req.query));
    }),

    create: asyncHandler(async (req, res) => {
      const employee = await service.createEmployee(req.body ?? {});
      res.status(201).json(employee);
    }),

    update: asyncHandler(async (req, res) => {
      const employeeId = parsePositiveInt(req.params.id, "id");
      const employee = await service.updateEmployee({
        actor: req.user,
        employeeId,
        input: req.body ?? {},
      });
      res.json(employee);
    }),
  };
}
