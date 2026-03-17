import { Subject, Teacher, TeacherClass } from "../config/database";
import Logger from "../config/logger";

const LOG = new Logger("workload-report.service.ts");
interface Teacher {
  teacherEmail: string;
  teacherName: string;
}

interface Subject {
  subjectCode: string;
  subjectName: string;
}

interface TeacherClass {
  teacherEmail: string;
  classCode: string;
  subjectCode: string;
}

interface SubjectResult {
  subjectCode: string;
  subjectName: string;
  numberOfClasses: number;
}

interface ResultData {
  teacherEmail: string;
  teacherName: string;
  subjects: SubjectResult[];
}


export const getWorkloadReport = async () => {
  try {
    const allPromises = [
      Teacher.findAll({ attributes: ["teacherEmail", "teacherName"] }),
      Subject.findAll({ attributes: ["subjectCode", "subjectName"] }),
      TeacherClass.findAll({
        attributes: ["teacherEmail", "classCode", "subjectCode"],
      }),
    ];
    const promiseResult = await Promise.all(allPromises);

    const allTeachers: Teacher[] = promiseResult[0].map((teacher: any) => {
      return {
        teacherEmail: teacher.teacherEmail,
        teacherName: teacher.teacherName,
      };
    });
    const allSubjects = promiseResult[1].map((subject: any) => {
      return {
        subjectCode: subject.subjectCode,
        subjectName: subject.subjectName,
      };
    });

    const teacherClass = promiseResult[2].map((teacherClass: any) => {
      return {
        teacherEmail: teacherClass.teacherEmail,
        classCode: teacherClass.classCode,
        subjectCode: teacherClass.subjectCode,
      };
    });

    const subjectMap = new Map<string, string>();
    for (const subject of allSubjects) {
      subjectMap.set(subject.subjectCode, subject.subjectName);
    }

    // 2. Group classes by teacher, then by subject using Maps and Sets
    // Structure: Map<teacherEmail, Map<subjectCode, Set<classCode>>>
    const workloadMap = new Map<string, Map<string, Set<string>>>();

    for (const tc of teacherClass) {
      // Initialize teacher map if it doesn't exist
      if (!workloadMap.has(tc.teacherEmail)) {
        workloadMap.set(tc.teacherEmail, new Map());
      }

      const teacherSubjects = workloadMap.get(tc.teacherEmail)!;

      // Initialize subject set if it doesn't exist
      if (!teacherSubjects.has(tc.subjectCode)) {
        teacherSubjects.set(tc.subjectCode, new Set());
      }

      // Add the classCode to the Set.
      // Using a Set ensures that if a teacher is accidentally assigned the same class twice, it only counts once!
      teacherSubjects.get(tc.subjectCode)!.add(tc.classCode);
    }

    // 3. Map over allTeachers to build the final ResultData array
    const result: ResultData[] = allTeachers.map((teacher) => {
      const teacherSubjectsMap = workloadMap.get(teacher.teacherEmail);
      const subjects: SubjectResult[] = [];

      // If the teacher has classes, format them into the SubjectResult structure
      if (teacherSubjectsMap) {
        teacherSubjectsMap.forEach((classesSet, subjectCode) => {
          subjects.push({
            subjectCode: subjectCode,
            subjectName: subjectMap.get(subjectCode) || "Unknown Subject", // Fast O(1) lookup
            numberOfClasses: classesSet.size, // The Set automatically gives us the unique count
          });
        });
      }

      return {
        teacherEmail: teacher.teacherEmail,
        teacherName: teacher.teacherName,
        subjects: subjects,
      };
    });
    console.log(result[0].subjects);
    return result;
  } catch (error: any) {
    LOG.error(error);
    throw error;
  }
};

// getWorkloadReport().finally(() => process.exit(0));
