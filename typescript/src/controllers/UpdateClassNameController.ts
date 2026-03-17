import { updateClassName } from "../services/class-update.service";
import Logger from "../config/logger";
import Express, { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import z from "zod";

const UpdateClassNameController = Express.Router();
const LOG = new Logger("UpdateClassNameController.ts");

const requestBodySchema = z.object({
  className: z.string(),
});

const updateClassNameHandler: RequestHandler = async (req, res) => {
  try {
    const { classCode } = req.params;
    const { data, success } = requestBodySchema.safeParse(req.body);
    if (!success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        message: "className is required and must be a string",
      });
    }
    const { className } = data;
    await updateClassName(classCode, className);

    return res.sendStatus(StatusCodes.NO_CONTENT);
  } catch (error) {
    return res.sendStatus(StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

UpdateClassNameController.put("/class/:classCode", updateClassNameHandler);

export default UpdateClassNameController;
