// GrantWise API Types — matches backend Pydantic schemas exactly

export interface Organization {
  id: string;
  name: string;
  country: string;
  sector: string;
  services: string[];
  certifications: string[];
  years_of_experience: number;
  team_size: number;
  past_projects: string[];
  website?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface OrganizationCreate {
  name: string;
  country: string;
  sector: string;
  services: string[];
  certifications: string[];
  years_of_experience: number;
  team_size: number;
  past_projects: string[];
  website?: string;
  description?: string;
}

export type OpportunityStatus = 'pending' | 'analyzing' | 'complete' | 'failed';
export type Recommendation = 'Apply' | 'Reject' | 'Human Review';
export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface Opportunity {
  id: string;
  organization_id: string;
  file_name: string;
  file_url?: string;
  title?: string;
  funder?: string;
  deadline?: string;
  funding_amount?: string;
  location?: string;
  sector?: string;
  scope?: string;
  status: OpportunityStatus;
  created_at: string;
  updated_at: string;
}

export interface Risk {
  id: string;
  analysis_result_id: string;
  opportunity_id: string;
  category: string;
  description: string;
  severity: RiskSeverity;
  mitigation?: string;
}

export interface RequiredDocument {
  id: string;
  opportunity_id: string;
  document_name: string;
  is_mandatory: boolean;
  notes?: string;
}

export interface ChecklistItem {
  id: string;
  opportunity_id: string;
  item: string;
  category: string;
  is_completed: boolean;
  priority: string;
}

export interface AnalysisResult {
  id: string;
  opportunity_id: string;
  fit_score: number;
  confidence_score: number;
  recommendation: Recommendation;
  reasoning: string;
  escalation_status: boolean;
  escalation_reason?: string;
  matching_factors: string[];
  gap_factors: string[];
  overall_risk_level: RiskLevel;
  extracted_title?: string;
  extracted_funder?: string;
  extracted_deadline?: string;
  extracted_funding_amount?: string;
  extracted_location?: string;
  extracted_sector?: string;
  extracted_scope?: string;
  eligibility_criteria: string[];
  evaluation_criteria: string[];
  submission_requirements: string[];
  created_at: string;
}

export interface OpportunityDetail extends Opportunity {
  analysis?: AnalysisResult;
  risks: Risk[];
  required_documents: RequiredDocument[];
  proposal_checklist: ChecklistItem[];
}

export interface APIResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface UploadResponse {
  opportunity_id: string;
  file_name: string;
  page_count: number;
  character_count: number;
  text_preview: string;
  status: OpportunityStatus;
}

export interface AnalyzeResponse {
  opportunity_id: string;
  analysis_id: string;
  fit_score: number;
  confidence_score: number;
  recommendation: Recommendation;
  escalation: boolean;
  risk_level: RiskLevel;
  ai_errors: string[];
}
