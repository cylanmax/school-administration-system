import Logger from "../config/logger";
import { Class } from "../config/database";

const LOG = new Logger("class-update.service.ts");
export const updateClassName = async (
  classCode: string,
  newClassName: string,
): Promise<boolean> => {
  try {
    const result = await Class.update(
      { className: newClassName },
      { where: { classCode } },
    );
    if (result[0] === 0) {
      LOG.warn(`No class found with classCode ${classCode} to update`);
      return false;
    }
    LOG.info(
      `Successfully updated class name for classCode ${classCode} to ${newClassName}`,
    );
    return true;
  } catch (error: any) {
    LOG.error(`Failed to update class name: ${error.message}`);
    throw new Error(`Failed to update class name: ${error.message}`);
  }
};
