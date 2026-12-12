import { apiRequest } from './client'
import type { InquiryType } from './types'

export type InquiryStatus = 'New' | 'Contacted' | 'Closed'

export type AdminInquiry = {
  id: string
  type: InquiryType
  fullName: string
  phone: string
  email: string
  licence: string | null
  experience: string | null
  preferredTimes: string | null
  message: string | null
  createdAt: string
  status: InquiryStatus
  statusUpdatedAt: string | null
  statusUpdatedByName: string | null
}

// Returns all inquiries, newest first. The page groups and filters them itself.
export function getAdminInquiries() {
  return apiRequest<AdminInquiry[]>('/api/admin/inquiries')
}

export function updateAdminInquiryStatus(inquiryId: string, status: InquiryStatus) {
  return apiRequest<AdminInquiry>(`/api/admin/inquiries/${encodeURIComponent(inquiryId)}/status`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  })
}
