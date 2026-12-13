import {
  addGoalStepTool,
  addGoalTool,
  addHabitTool,
  addTodoTool,
  completeGoalStepTool,
  editGoalStepTool,
  editGoalTool,
  editHabitTool,
  editTodoTool,
  moveGoalStepTool,
  setHabitDoneTool,
  setTodoDoneTool,
} from './changeTools';
import { type ConnectorTool } from './ConnectorTool';
import { goalsTool, habitsTool, partnerTool, todosTool } from './readTools';
import { todayTool } from './todayTool';

/**
 * Everything Claude can do in Belay. All of it is listed even when the user chose read-only, so
 * switching in Settings works from the next request; the database refuses the changes.
 */
export const connectorTools = [
  todayTool,
  goalsTool,
  habitsTool,
  todosTool,
  partnerTool,
  setHabitDoneTool,
  setTodoDoneTool,
  completeGoalStepTool,
  addTodoTool,
  editTodoTool,
  addHabitTool,
  editHabitTool,
  addGoalTool,
  editGoalTool,
  addGoalStepTool,
  editGoalStepTool,
  moveGoalStepTool,
] as unknown as readonly ConnectorTool[];
