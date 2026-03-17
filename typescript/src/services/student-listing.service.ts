import z from "zod";
import axios from "axios";
import sequelize from "../config/database";
import Logger from "../config/logger";

const LOG = new Logger("student-listing.service.ts");

const externalStudentsSchema = z.object({
  count: z.coerce.number(),
  students: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      email: z.email(),
      isExternal: z.boolean().default(true),
    }),
  ),
});

export const getExternalStudents = async (classCode: string) => {
  try {
    const externalApiUrl = `http://localhost:5001/students?class=${classCode}&offset=${0}&limit=${500}`;

    const externalStudentResponses = await axios.get(externalApiUrl);
    if (externalStudentResponses.status != 200) {
      LOG.error(
        `Failed to fetch external students for class ${classCode} Status code: ${externalStudentResponses.status}`,
      );
      throw "UNABLE TO GET EXTERNAL STUDENTS";
    }
    const parsedExternalStudents = externalStudentsSchema.safeParse(
      externalStudentResponses.data,
    );
    if (!parsedExternalStudents.success) {
      LOG.error(
        `Failed to parse external students for class ${classCode} Errors: ${JSON.stringify(parsedExternalStudents.error.issues)}`,
      );
      throw "UNABLE TO GET EXTERNAL STUDENTS";
    }
    return parsedExternalStudents.data;
  } catch (error: any) {
    LOG.error(
      `Error fetching external students for class ${classCode} Error: ${error.message}`,
    );
    throw "UNABLE TO GET EXTERNAL STUDENTS";
  }
};

const getInternalStudents = async (classCode: string) => {
  try {
    const [result, metadata] = await sequelize.query(
      `SELECT s.id, s.studentName as name, s.studentEmail as email 
    FROM StudentClasses sc 
    LEFT JOIN Students s ON sc.studentEmail = s.studentEmail 
    WHERE sc.classCode = ? `,
      {
        replacements: [classCode],
      },
    );

    return {
      count: result.length,
      students: result.map((student: any) => ({
        id: student.id,
        name: student.name,
        email: student.email,
        isExternal: false,
      })),
    };
  } catch (error: any) {
    LOG.error(error);
    throw "UNABLE TO GET INTERNAL STUDENTS";
  }
};

export const getStudentListing = async (
  classCode: string,
  offset: number,
  limit: number,
) => {
  //Get external student list
  const externalStudents = await getExternalStudents(classCode);
  //Get internal student list
  const internalStudents = await getInternalStudents(classCode);
  const allStudents = [
    ...externalStudents.students,
    ...internalStudents.students,
  ];
  const paginatedStudents = allStudents.slice(offset, offset + limit);
  return {
    count: externalStudents.count + internalStudents.count,
    students: paginatedStudents,
  };
};
