import axios from 'axios';
import { config } from '../config/index.js';
import { getMasterDb } from '../config/db.js';
import { TenantSchema } from '../models/master/tenant.model.js';
import { logger } from '../utils/logger.js';

interface GrowConfig {
  userId: string;
  pageCode: string;
  apiKey: string;
  sdkWalletApiKey: string;
  sandboxMode: boolean;
}

const getGrowBaseUrl = (sandboxMode: boolean): string => {
  return sandboxMode ? config.grow.sandboxUrl : config.grow.productionUrl;
};

export const getGrowConfigForTenant = async (tenantId: string): Promise<GrowConfig> => {
  const masterDb = getMasterDb();
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);
  const tenant = await TenantModel.findById(tenantId);

  if (!tenant) throw new Error('Tenant not found');

  const gs = tenant.growSettings || {};
  return {
    userId: gs.userId || config.grow.defaultUserId,
    pageCode: gs.pageCode || config.grow.defaultPageCode,
    apiKey: gs.apiKey || config.grow.defaultApiKey,
    sdkWalletApiKey: gs.sdkWalletApiKey || config.grow.sdkWalletApiKey,
    sandboxMode: gs.sandboxMode ?? config.grow.sandboxMode,
  };
};

export const createPaymentProcess = async (
  tenantId: string,
  params: {
    fullName: string;
    email: string;
    phone: string;
    sum: number;
    description: string;
    paymentNum?: number;
    successUrl?: string;
    cancelUrl?: string;
    customFields?: Record<string, string>;
  },
): Promise<{ paymentUrl: string; processId: string; processToken: string }> => {
  const growConfig = await getGrowConfigForTenant(tenantId);
  const baseUrl = getGrowBaseUrl(growConfig.sandboxMode);

  const formData = new URLSearchParams();
  formData.append('userId', growConfig.userId);
  formData.append('apiKey', growConfig.apiKey);
  formData.append('pageCode', growConfig.pageCode);
  formData.append('sum', params.sum.toString());
  formData.append('description', params.description);
  formData.append('pageField[fullName]', params.fullName);
  formData.append('pageField[phone]', params.phone);
  formData.append('pageField[email]', params.email);
  formData.append('paymentNum', (params.paymentNum || 1).toString());
  formData.append('lang', 'heb');
  formData.append('currency', 'ILS');
  formData.append('notifyUrl', config.paymentWebhookUrl);

  if (params.successUrl) formData.append('successUrl', params.successUrl);
  if (params.cancelUrl) formData.append('cancelUrl', params.cancelUrl);

  // Custom fields for webhook identification
  if (params.customFields) {
    Object.entries(params.customFields).forEach(([key, value]) => {
      formData.append(key, value);
    });
  }

  try {
    logger.info(`Creating payment process: sum=${params.sum}, description=${params.description}`);

    const response = await axios.post(
      `${baseUrl}/createPaymentProcess`,
      formData,
      {
        headers: {
          'x-api-key': growConfig.sdkWalletApiKey,
        },
      },
    );

    const { data, status, err } = response.data;
    if (status !== 1 || !data) {
      throw new Error(`Grow Error: ${err?.message || 'Unknown error'}`);
    }

    logger.info(`Payment process created successfully: ${JSON.stringify(data)}`);

    return {
      paymentUrl: data.url,
      processId: data.processId?.toString() || '',
      processToken: data.processToken || '',
    };
  } catch (error: any) {
    logger.error(`createPaymentProcess error: ${error.message}`, { responseData: error.response?.data });
    throw error;
  }
};

export const approveTransaction = async (
  tenantId: string,
  transactionData: {
    transactionId: string;
    transactionToken: string;
    transactionTypeId: string;
    paymentType: string;
    sum: string;
    firstPaymentSum: string;
    periodicalPaymentSum: string;
    paymentsNum: string;
    allPaymentsNum: string;
    paymentDate: string;
    asmachta: string;
    description: string;
    fullName: string;
    payerPhone: string;
    payerEmail: string;
    cardSuffix: string;
    cardType: string;
    cardTypeCode: string;
    cardBrand: string;
    cardBrandCode: string;
    cardExp: string;
    processId: string;
    processToken: string;
  },
): Promise<unknown> => {
  const growConfig = await getGrowConfigForTenant(tenantId);
  const baseUrl = getGrowBaseUrl(growConfig.sandboxMode);

  const formData = new URLSearchParams();
  formData.append('pageCode', growConfig.pageCode);

  // Append all transaction data
  Object.entries(transactionData).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value.toString());
    }
  });

  try {
    const response = await axios.post(
      `${baseUrl}/approveTransaction`,
      formData,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      },
    );

    logger.info(`Transaction approved: ${transactionData.transactionId}`);
    return response.data;
  } catch (error: any) {
    logger.error(`approveTransaction error: ${error.message}`);
    throw error;
  }
};
