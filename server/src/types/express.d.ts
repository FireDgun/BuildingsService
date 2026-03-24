import { Connection } from 'mongoose';
import { UserRole } from '@buildings-service/shared';

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        tenantId: string;
        role: UserRole;
        email: string;
        buildingId?: string;
      };
      tenantDb?: Connection;
    }
  }
}
