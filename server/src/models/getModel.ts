import { Connection, Model, Document } from 'mongoose';
import { UserSchema } from './tenant/user.model.js';
import { BuildingSchema } from './tenant/building.model.js';
import { ApartmentSchema } from './tenant/apartment.model.js';
import { ServiceRequestSchema } from './tenant/serviceRequest.model.js';
import { PaymentSchema } from './tenant/payment.model.js';
import { InvoiceSchema } from './tenant/invoice.model.js';
import { NotificationSchema } from './tenant/notification.model.js';
import { QRCodeSchema } from './tenant/qrCode.model.js';
import { QRScanSchema } from './tenant/qrScan.model.js';
import { BuildingApprovalSchema } from './tenant/buildingApproval.model.js';
import { RoomSchema } from './tenant/room.model.js';
import { RoomBookingSchema } from './tenant/roomBooking.model.js';
import { CommitteeMessageSchema } from './tenant/committeeMessage.model.js';
import { VotingSessionSchema } from './tenant/votingSession.model.js';
import { VoteSchema } from './tenant/vote.model.js';

const schemas: Record<string, any> = {
  User: UserSchema,
  Building: BuildingSchema,
  Apartment: ApartmentSchema,
  ServiceRequest: ServiceRequestSchema,
  Payment: PaymentSchema,
  Invoice: InvoiceSchema,
  Notification: NotificationSchema,
  QRCode: QRCodeSchema,
  QRScan: QRScanSchema,
  BuildingApproval: BuildingApprovalSchema,
  Room: RoomSchema,
  RoomBooking: RoomBookingSchema,
  CommitteeMessage: CommitteeMessageSchema,
  VotingSession: VotingSessionSchema,
  Vote: VoteSchema,
};

export type ModelName = keyof typeof schemas;

// Track which tenant DBs have been fully initialized
const initializedDbs = new WeakSet<Connection>();

/**
 * Ensure all models are registered on the tenant DB connection.
 * This is necessary for Mongoose populate() to work across models.
 */
function ensureAllModels(tenantDb: Connection): void {
  if (initializedDbs.has(tenantDb)) return;

  for (const [name, schema] of Object.entries(schemas)) {
    if (!tenantDb.models[name]) {
      tenantDb.model(name, schema);
    }
  }
  initializedDbs.add(tenantDb);
}

export function getTenantModel<T extends Document = Document>(
  tenantDb: Connection,
  modelName: ModelName,
): Model<T> {
  // Register all models eagerly to support populate() refs
  ensureAllModels(tenantDb);
  return tenantDb.models[modelName as string] as Model<T>;
}
