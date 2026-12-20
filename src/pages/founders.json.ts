import { members, families } from '../lib/data';
import { AS_OF } from '../i18n';

export const GET = () => Response.json({ asOf: AS_OF, families, members });
