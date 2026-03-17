import Express, { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import Logger from "../config/logger";
import upload from "../config/multer";
import { convertCsvToJson } from "../utils";
import z from "zod";
import { processUploadData } from "../services/data-import.service";

const DataImportController = Express.Router();
const LOG = new Logger("DataImportController.ts");

const validateSchema = z.object({
  teacherEmail: z.email(),
  teacherName: z.string(),
  studentEmail: z.string(),
  studentName: z.string(),
  classCode: z.string(),
  className: z.string(),
  subjectCode: z.string(),
  subjectName: z.string(),
  toDelete: z.coerce.string().min(0).max(1),
});

interface Item {
  teacherEmail: string;
  teacherName: string;
  studentEmail: string;
  studentName: string;
  classCode: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  validateStatus?: boolean;
  error?: z.core.$ZodIssue[];
  toDelete: string;
}

// TODO: Please implement Question 1 requirement here
const dataImportHandler: RequestHandler = async (req, res) => {
  const { file } = req;
  if (!file) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      message: "CSV file is required",
    });
  }
  const data = await convertCsvToJson(file.path);
  // LOG.info(JSON.stringify(data, null, 2));

  //Check the header of the data
  const expectedHeaders = Object.keys(validateSchema.shape);
  const actualHeaders = Object.keys(data[0]);
  const missingHeaders = expectedHeaders.filter(
    (header) => !actualHeaders.includes(header),
  );
  if (missingHeaders.length > 0) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      message: `Missing required headers: ${missingHeaders.join(", ")}`,
    });
  }
  const parsedData: Item[] = [];
  for (const i in data) {
    const row = data[i];

    const parsedRow = validateSchema.safeParse(row);

    if (!parsedRow.success) {
      const rowData = {
        ...row,
        validateStatus: false,
        error: parsedRow.error.issues,
      };
      parsedData.push(rowData);
      continue;
    }
    parsedData.push({ ...parsedRow.data, validateStatus: true });
  }

  if (parsedData.findIndex((row) => row.validateStatus === false) !== -1) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      message: "Invalid data in CSV file",
      data: parsedData,
    });
  }

  const result = await processUploadData(parsedData);
  return res.json({
    success: result.success,
    message: "Data processed successfully",
    data: result,
  });
};

DataImportController.post("/upload", upload.single("data"), dataImportHandler);

export default DataImportController;
