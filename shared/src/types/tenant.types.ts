import { TenantPlan } from '../enums/statuses.enum.js';

export interface IGrowSettings {
  userId?: string;
  pageCode?: string;
  standingOrderPageCode?: string;
  apiKey?: string;
  sdkWalletApiKey?: string;
  webhookSecret?: string;
  sandboxMode: boolean;
}

export interface ITenantSettings {
  defaultLanguage: string;
  currency: string;
  timezone: string;
  smsEnabled: boolean;
  emailEnabled: boolean;
  pushEnabled: boolean;
}

export interface ITenant {
  _id: string;
  name: string;
  slug: string;
  dbName: string;
  contactEmail: string;
  contactPhone?: string;
  address?: string;
  logo?: string;
  plan: TenantPlan;
  isActive: boolean;
  growSettings: IGrowSettings;
  settings: ITenantSettings;
  maxBuildings: number;
  maxUsersPerBuilding: number;
  createdAt: Date;
  updatedAt: Date;
}
