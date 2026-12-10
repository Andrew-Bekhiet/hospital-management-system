import { asyncHandler } from "../../middleware/error_handler.js";
import { parsePositiveInt } from "../../utils/validation.js";

export function createLabController(service) {
  return {
    release: asyncHandler(async (req, res) => {
      const labOrderId = parsePositiveInt(req.params.id, "id");
      res.json(await service.releaseResult({ user: req.user, labOrderId }));
    }),
  };
}
