// GrantWise API Client — all backend calls go through this module

import type {
  APIResponse,
  Organization,
  OrganizationCreate,
  Opportunity,
  OpportunityDetail,
  UploadResponse,
  AnalyzeResponse,
} from './types';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000';

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<APIResponse<T>> {
  const url = `${BASE_URL}/api/v1${path}`;

  const headers: Record<string, string> = {};
  if (options.body && typeof options.body === 'string') {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string>) },
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json.message ?? `Request failed: ${res.status}`);
  }
  return json as APIResponse<T>;
}

// ── Organizations ─────────────────────────────────────────────────────────────

export const organizationsApi = {
  create: (payload: OrganizationCreate) =>
    request<Organization>('/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  list: () => request<Organization[]>('/organizations'),

  get: (id: string) => request<Organization>(`/organizations/${id}`),

  update: (id: string, payload: OrganizationCreate) =>
    request<Organization>(`/organizations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  delete: (id: string) =>
    request<null>(`/organizations/${id}`, { method: 'DELETE' }),
};

// ── Opportunities ─────────────────────────────────────────────────────────────

export const opportunitiesApi = {
  upload: async (
    organizationId: string,
    file: File
  ): Promise<APIResponse<UploadResponse>> => {
    const form = new FormData();
    form.append('organization_id', organizationId);
    form.append('file', file);
    const url = `${BASE_URL}/api/v1/opportunities/upload`;
    const res = await fetch(url, { method: 'POST', body: form });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message ?? `Upload failed: ${res.status}`);
    return json;
  },

  analyze: (opportunityId: string, organizationId: string) =>
    request<AnalyzeResponse>('/opportunities/analyze', {
      method: 'POST',
      body: JSON.stringify({
        opportunity_id: opportunityId,
        organization_id: organizationId,
      }),
    }),

  list: (organizationId?: string) => {
    const qs = organizationId ? `?organization_id=${organizationId}` : '';
    return request<Opportunity[]>(`/opportunities${qs}`);
  },

  get: (id: string) => request<OpportunityDetail>(`/opportunities/${id}`),

  delete: (id: string) =>
    request<null>(`/opportunities/${id}`, { method: 'DELETE' }),
};
