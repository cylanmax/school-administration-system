import { CsvItem } from "CsvItem";
import Logger from "../config/logger";
import sequelize, {
  Class,
  Lesson,
  Student,
  StudentClass,
  Subject,
  Teacher,
  TeacherClass,
} from "../config/database";
import { Transaction } from "sequelize";
import { getExternalStudents } from "./student-listing.service";

type ResultRow = CsvItem & {
  status: "pending" | "added" | "skipped" | "deleted" | "already_enrolled" | "failed";
  reason?: string;
};

export async function processUploadData(
  data: CsvItem[],
): Promise<{ success: boolean; results: ResultRow[] }> {
  const LOG = new Logger("data-upload.service.ts");
  const MAX_PER_CLASS = 500;

  // Prepare results array preserving original order
  const results: ResultRow[] = data.map((r) => ({ ...r, status: "pending" }));  
  const classes = new Map<string, string>();
  const subjects = new Map<string, string>();
  const teachers = new Map<string, string>();
  const students = new Map<string, string>();

  const deletes: Array<{
    studentEmail: string;
    teacherEmail: string;
    classCode: string;
    subjectCode: string;
    index: number;
  }> = [];

  type AddRecord = {
    studentEmail: string;
    studentName: string;
    teacherEmail: string;
    teacherName: string;
    classCode: string;
    className: string;
    subjectCode: string;
    subjectName: string;
    index: number;
  };
  const additions: AddRecord[] = [];

  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (row.toDelete === "1") {
      deletes.push({
        studentEmail: row.studentEmail,
        teacherEmail: row.teacherEmail,
        classCode: row.classCode,
        subjectCode: row.subjectCode,
        index: i,
      });
    } else {
      classes.set(row.classCode, row.className);
      subjects.set(row.subjectCode, row.subjectName);
      teachers.set(row.teacherEmail, row.teacherName);
      students.set(row.studentEmail, row.studentName);
      additions.push({
        studentEmail: row.studentEmail,
        studentName: row.studentName,
        teacherEmail: row.teacherEmail,
        teacherName: row.teacherName,
        classCode: row.classCode,
        className: row.className,
        subjectCode: row.subjectCode,
        subjectName: row.subjectName,
        index: i,
      });
    }
  }

  // Run deletions first to free slots
  if (deletes.length) {
    await Promise.all(
      deletes.map(async (d) => {
        try {
          await Lesson.destroy({
            where: {
              studentEmail: d.studentEmail,
              teacherEmail: d.teacherEmail,
              classCode: d.classCode,
              subjectCode: d.subjectCode,
            },
          });
          results[d.index].status = "deleted";
        } catch (err: any) {
          LOG.error(err);
          results[d.index].status = "failed";
          results[d.index].reason = "delete_failed";
        }
      }),
    );
  }

  // Upsert parent entities
  const parentPromises = [
    ...Array.from(classes).map(([classCode, className]) =>
      Class.upsert({ classCode, className }),
    ),
    ...Array.from(subjects).map(([subjectCode, subjectName]) =>
      Subject.upsert({ subjectCode, subjectName }),
    ),
    ...Array.from(teachers).map(([teacherEmail, teacherName]) =>
      Teacher.upsert({ teacherEmail, teacherName }),
    ),
    ...Array.from(students).map(([studentEmail, studentName]) =>
      Student.upsert({ studentEmail, studentName }),
    ),
  ];
  await Promise.all(parentPromises);

  // Group additions by class and dedupe duplicates in the same file (mark duplicates)
  const additionsByClass = new Map<string, Map<string, AddRecord>>();
  for (const rec of additions) {
    const m = additionsByClass.get(rec.classCode) ?? new Map<string, AddRecord>();
    if (m.has(rec.studentEmail)) {
      // duplicate in file — mark later row as skipped duplicate
      results[rec.index].status = "skipped";
      results[rec.index].reason = "duplicate_in_file";
    } else {
      m.set(rec.studentEmail, rec);
      additionsByClass.set(rec.classCode, m);
    }
  }

  // Process each class in its own transaction (first-come-first-served)
  for (const [classCode, studentMap] of additionsByClass) {
    await sequelize.transaction(
      { isolationLevel: Transaction.ISOLATION_LEVELS.SERIALIZABLE },
      async (t) => {
        let externalCount = 0;
        try {
          const ext = await getExternalStudents(classCode);
          externalCount = ext?.count ?? 0;
        } catch (err) {
          LOG.error(`Unable to fetch external students for ${classCode}: ${String(err)}`);
          externalCount = 0;
        }

        const internalCount = await StudentClass.count({
          where: { classCode },
          transaction: t,
        });

        const available = Math.max(0, MAX_PER_CLASS - (externalCount + internalCount));
        const emails = Array.from(studentMap.keys());

        if (available <= 0) {
          // class full — mark all rows skipped
          for (const r of studentMap.values()) {
            results[r.index].status = "skipped";
            results[r.index].reason = "class_full";
          }
          return;
        }

        // Find already enrolled among candidates
        const existing = await StudentClass.findAll({
          where: { classCode, studentEmail: emails },
          attributes: ["studentEmail"],
          transaction: t,
        });
        const existingSet = new Set(existing.map((e: any) => e.studentEmail));
        const candidates = emails.filter((e) => !existingSet.has(e));

        const toAdd = candidates.slice(0, available);
        const notAdded = candidates.slice(available);

        // Upsert chosen students and relations
        await Promise.all(
          toAdd.map(async (studentEmail) => {
            const r = studentMap.get(studentEmail)!;
            try {
              await Student.upsert(
                { studentEmail: r.studentEmail, studentName: r.studentName },
                { transaction: t },
              );
              await StudentClass.upsert(
                { studentEmail: r.studentEmail, classCode: r.classCode },
                { transaction: t },
              );
              await Lesson.upsert(
                {
                  studentEmail: r.studentEmail,
                  teacherEmail: r.teacherEmail,
                  classCode: r.classCode,
                  subjectCode: r.subjectCode,
                },
                { transaction: t },
              );
              await TeacherClass.upsert(
                {
                  teacherEmail: r.teacherEmail,
                  classCode: r.classCode,
                  subjectCode: r.subjectCode,
                },
                { transaction: t },
              );
              results[r.index].status = "added";
            } catch (err: any) {
              LOG.error(err);
              results[r.index].status = "failed";
              results[r.index].reason = "db_error";
            }
          }),
        );

        // Mark those not added due to limit
        for (const e of notAdded) {
          const r = studentMap.get(e)!;
          results[r.index].status = "skipped";
          results[r.index].reason = "class_limit_reached";
        }

        // Mark those already enrolled
        for (const e of emails.filter((em) => existingSet.has(em))) {
          const r = studentMap.get(e)!;
          results[r.index].status = "already_enrolled";
          results[r.index].reason = "already_enrolled";
        }
      },
    );
  }

  // Any remaining rows still 'pending' (unexpected) mark as failed
  for (let i = 0; i < results.length; i++) {
    if (results[i].status === "pending") {
      results[i].status = "failed";
      results[i].reason = results[i].reason ?? "unprocessed";
    }
  }

  LOG.info("Data processing completed");
  return { success: true, results };
}
