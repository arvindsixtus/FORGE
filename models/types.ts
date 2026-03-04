export type Gender = "female" | "male" | "other" | "unknown";

export interface Address {
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

export interface PatientInfo {
  patientId: string;
  memberId?: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string; // ISO date: YYYY-MM-DD
  gender: Gender;
  phone?: string;
  email?: string;
  address?: Address;
  primaryCareProviderId?: string;
  payerId?: string;
  planId?: string;
  enrollmentStartDate?: string; // ISO date
  enrollmentEndDate?: string; // ISO date
  active: boolean;
  tags?: string[];
}

export type ClaimType = "medical" | "pharmacy";
export type ClaimStatus = "submitted" | "adjudicated" | "denied" | "paid" | "reversed";

export interface DiagnosisCode {
  system: "ICD-10-CM" | "SNOMED" | string;
  code: string;
  description?: string;
  primary?: boolean;
}

export interface ProcedureCode {
  system: "CPT" | "HCPCS" | "SNOMED" | string;
  code: string;
  description?: string;
}

export interface ServiceLine {
  lineNumber: number;
  procedureCode?: ProcedureCode;
  revenueCode?: string;
  placeOfService?: string;
  quantity?: number;
  billedAmount?: number;
  allowedAmount?: number;
  paidAmount?: number;
  diagnosisPointers?: number[];
}

export interface ClaimInfo {
  claimId: string;
  patientId: string;
  memberId?: string;
  claimType: ClaimType;
  claimStatus: ClaimStatus;
  payerId?: string;
  providerId?: string;
  facilityId?: string;
  serviceStartDate: string; // ISO date
  serviceEndDate?: string; // ISO date
  receivedDate?: string; // ISO date
  adjudicationDate?: string; // ISO date
  diagnosisCodes?: DiagnosisCode[];
  serviceLines?: ServiceLine[];
  totalBilledAmount?: number;
  totalAllowedAmount?: number;
  totalPaidAmount?: number;
}

export type DrugCodeSystem = "NDC" | "RxNorm" | string;

export interface DrugInfo {
  drugId: string;
  codeSystem: DrugCodeSystem;
  code: string;
  genericName: string;
  brandName?: string;
  therapeuticClass?: string;
  route?: string;
  strength?: string;
  form?: string;
  maintenanceDrug?: boolean;
  controlledSubstanceSchedule?: "I" | "II" | "III" | "IV" | "V" | "none";
}

export interface DrugClaimInfo {
  pharmacyClaimId: string;
  claimId?: string;
  patientId: string;
  drugId: string;
  fillDate: string; // ISO date
  daysSupply?: number;
  quantityDispensed?: number;
  prescriberId?: string;
  pharmacyId?: string;
  refillNumber?: number;
  paidAmount?: number;
}
