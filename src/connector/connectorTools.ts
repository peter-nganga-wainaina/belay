import { type ConnectorTool } from './ConnectorTool';
import { todayTool } from './todayTool';

/** Everything Claude can do in Belay. */
export const connectorTools = [todayTool] as unknown as readonly ConnectorTool[];
