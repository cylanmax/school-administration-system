import { updateClassName } from "../services/class-update.service";
import Logger from "../config/logger";
import Express, { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import z from "zod";
import { getWorkloadReport } from "../services/workload-report.service";

const WorkloadReportController = Express.Router();
const LOG = new Logger("WorkloadReportController.ts");

const workloadReportHandler: RequestHandler = async (req, res) => {
  try {
    const results = await getWorkloadReport();
    return res.status(StatusCodes.OK).json(results);
  } catch (error) {
    return res.sendStatus(StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

WorkloadReportController.get("/reports/workload", workloadReportHandler);

export default WorkloadReportController;
