import { asyncHandler } from "../../middleware/error_handler.js";

export function createStatisticsController(service) {
  return {
    dashboard: asyncHandler(async (req, res) => {
      res.json(await service.getDashboard(req.query));
    }),
  };
}
