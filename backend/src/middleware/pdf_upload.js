import multer from "multer";
import { AppError } from "./error_handler.js";

export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024;

const receivePdfFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_SIZE_BYTES, files: 1 },
  fileFilter(_req, file, callback) {
    if (file.mimetype !== "application/pdf") {
      callback(new AppError(400, "file must be a PDF."));
      return;
    }
    callback(null, true);
  },
}).single("file");

export function receivePdf(req, res, next) {
  receivePdfFile(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      const isTooLarge = error.code === "LIMIT_FILE_SIZE";
      next(
        new AppError(
          isTooLarge ? 413 : 400,
          isTooLarge
            ? "PDF file must be 10 MB or smaller."
            : "Request must contain one file in the 'file' field.",
        ),
      );
      return;
    }
    if (error) {
      next(error);
      return;
    }
    if (!req.file) {
      next(new AppError(400, "A PDF file is required in the 'file' field."));
      return;
    }
    next();
  });
}
