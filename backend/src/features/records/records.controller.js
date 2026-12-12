import { asyncHandler } from "../../middleware/error_handler.js";
import { parsePositiveInt } from "../../utils/validation.js";

// The stored name is user-supplied, so it is reduced to characters that
// cannot break out of the quoted header value.
function contentDisposition(fileName) {
  const safeName = fileName.replace(/[^\x20-\x7E]|["\\]/g, "_");
  return `inline; filename="${safeName}"`;
}

function sendPdf(res, { fileName, content }) {
  res
    .status(200)
    .type("application/pdf")
    .set("Content-Disposition", contentDisposition(fileName))
    .send(content);
}

export function createRecordsController(service) {
  return {
    downloadEncounterRecord: asyncHandler(async (req, res) => {
      const encounterId = parsePositiveInt(req.params.id, "id");
      sendPdf(
        res,
        await service.getEncounterRecord({ user: req.user, encounterId }),
      );
    }),

    downloadLabResult: asyncHandler(async (req, res) => {
      const labOrderId = parsePositiveInt(req.params.id, "id");
      sendPdf(res, await service.getLabResult({ user: req.user, labOrderId }));
    }),
  };
}
