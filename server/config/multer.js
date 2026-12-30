import multer from "multer";
import path from "path";

const legacyDirectory =
  process.env.LEGACY_UPLOAD_DIR || process.env.UPLOAD_DIR;
export const legacyUploadDirectory = legacyDirectory
  ? path.resolve(legacyDirectory)
  : null;

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("only PDF files are allowed"), false);
  }
};

//config multer
const upload = multer({
  storage: storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760, //10mb
  },
});

export default upload;
