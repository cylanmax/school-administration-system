import axios from "axios";
import Logger from "../config/logger";
import Express, { RequestHandler } from "express";
import { StatusCodes } from "http-status-codes";
import z from "zod";
import { getStudentListing } from "../services/student-listing.service";

const StudentListingController = Express.Router();
const LOG = new Logger("StudentListingController.ts");

const querySchema = z.object({
  offset: z.coerce.number(),
  limit: z.coerce.number(),
});

const studentListingHandler: RequestHandler = async (req, res) => {
  try {
    const parsedQuery = querySchema.safeParse(req.query);
    const { classCode } = req.params;
    const totalCount: number = 0;
    if (!parsedQuery.success) {
      return res.status(StatusCodes.BAD_REQUEST).json({
        message:
          "Must provide offset (integer) and limit (integer) as part of query param",
      });
    }
    LOG.info(
      `Received request to list students for class ${classCode} with query ${JSON.stringify(parsedQuery.data)}`,
    );
    const { offset, limit } = parsedQuery.data;
    //Get external student list

    const result = await getStudentListing(classCode, offset, limit);

    return res.status(StatusCodes.OK).json(result);
  } catch (error) {
    return res.sendStatus(StatusCodes.INTERNAL_SERVER_ERROR);
  }
};

StudentListingController.get("/student/:classCode", studentListingHandler);

export default StudentListingController;
