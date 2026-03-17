import { DataTypes, Sequelize } from "sequelize";
import Logger from "./logger";

const LOG = new Logger("database.js");
const {
  DB_HOST = "localhost",
  DB_PORT = "33306",
  DB_SCHEMA = "school-administration-system",
  DB_USER = "root",
  DB_PW = "password",
  DB_POOL_ACQUIRE = "30000",
  DB_POOL_IDLE = "10000",
  DB_POOL_MAX_CONN = "10",
  DB_POOL_MIN_CONN = "1",
  DB_LOG_LEVEL = "info",
} = process.env;

const sequelize = new Sequelize(DB_SCHEMA, DB_USER, DB_PW, {
  dialect: "mysql",
  host: DB_HOST,
  port: parseInt(DB_PORT),
  pool: {
    acquire: parseInt(DB_POOL_ACQUIRE),
    idle: parseInt(DB_POOL_IDLE),
    max: parseInt(DB_POOL_MAX_CONN),
    min: parseInt(DB_POOL_MIN_CONN),
  },
  timezone: "+08:00",
  logging: (msg) => {
    LOG.log(DB_LOG_LEVEL, msg);
  },
});

export const Teacher = sequelize.define("Teachers", {
  teacherEmail: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },
  teacherName: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
});

export const Subject = sequelize.define("Subjects", {
  subjectCode: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true,
  },
  subjectName: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
});

export const Student = sequelize.define("Students", {
  studentEmail: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },
  studentName: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
});

export const TeacherClass = sequelize.define(
  "TeacherClasses",
  {
    teacherEmail: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    classCode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      references: {
        model: "Classes",
        key: "classCode",
      },
    },
    subjectCode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      references: {
        model: "Subjects",
        key: "subjectCode",
      },
    },
  },
  {
    indexes: [
      {
        unique: true,
        fields: ["teacherEmail", "classCode", "subjectCode"],
      },
    ],
  },
);

export const Class = sequelize.define("Classes", {
  classCode: {
    type: DataTypes.STRING(10),
    allowNull: false,
    unique: true,
  },
  className: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
});

export const StudentClass = sequelize.define(
  "StudentClasses",
  {
    studentEmail: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    classCode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      references: {
        model: "Classes",
        key: "classCode",
      },
    },
  },
  {
    indexes: [
      {
        unique: true,
        fields: ["studentEmail", "classCode"],
      },
    ],
  },
);

export const Lesson = sequelize.define(
  "Lessons",
  {
    studentEmail: {
      type: DataTypes.STRING(100),
      allowNull: false,
      references: {
        model: "Students",
        key: "studentEmail",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    teacherEmail: {
      type: DataTypes.STRING(100),
      allowNull: false,
      references: {
        model: "Teachers",
        key: "teacherEmail",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    classCode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      references: {
        model: "Classes",
        key: "classCode",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    subjectCode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      references: {
        model: "Subjects",
        key: "subjectCode",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  },
  {
    indexes: [
      {
        unique: true,
        fields: ["studentEmail", "teacherEmail", "classCode", "subjectCode"],
      },
    ],
  },
);

export const User = sequelize.define("Users", {
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
  },
  passwordHash: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM("admin", "teacher",),
    allowNull: false,    
  }
});

const firstInit = async () => {
  try {
    await sequelize.sync({});
    LOG.info("Connection has been established successfully.");
  } catch (error) {
    LOG.error(`Unable to connect to the database: ${error}`);
  }
};
// firstInit();

export default sequelize;
