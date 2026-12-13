import { type ConnectorTool } from './ConnectorTool';
import { goalsTool, habitsTool, partnerTool, todosTool } from './readTools';
import { todayTool } from './todayTool';

/** Everything Claude can do in Belay. */
export const connectorTools = [
  todayTool,
  goalsTool,
  habitsTool,
  todosTool,
  partnerTool,
] as unknown as readonly ConnectorTool[];
