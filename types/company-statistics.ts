export interface CompanyStatistics {
  id?: string;
  yearsInBusiness: number;
  students: number;
  placements: number;
  lecturers: number;
  staff: number;
  courses: number;
  updatedBy?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateCompanyStatisticsInput {
  yearsInBusiness: number;
  students: number;
  placements: number;
  lecturers: number;
  staff: number;
  courses: number;
}
