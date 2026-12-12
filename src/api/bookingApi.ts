import { apiRequest } from './client'
import type {
  CreateInquiryBody,
  InquiryReceivedResponse,
  McTrainingInquiry,
  RisktvaanMcInquiry,
  TestLessonRequest,
} from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function requireReceivedResponse(value: unknown): InquiryReceivedResponse {
  if (!isRecord(value) || value.status !== 'received') {
    throw new Error('Mottagaren kunde inte bekräfta att förfrågan togs emot.')
  }
  return { status: 'received' }
}

async function createInquiry(body: CreateInquiryBody) {
  const response = await apiRequest<unknown>('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  return requireReceivedResponse(response)
}

// Staff read the experience as text, so the select value is sent as its Swedish label.
const testLessonExperienceLabels: Record<Exclude<TestLessonRequest['experience'], ''>, string> = {
  beginner: 'Nybörjare',
  'private-practice': 'Övningskört privat',
  'previous-lessons': 'Tagit körlektioner tidigare',
}

export function createTestLessonRequest(request: TestLessonRequest, website = '') {
  return createInquiry({
    type: 'TestLesson',
    fullName: request.fullName,
    phone: request.phone,
    email: request.email,
    experience: request.experience ? testLessonExperienceLabels[request.experience] : '',
    preferredTimes: request.preferredTimes,
    message: request.message,
    website,
  })
}

export function createMcTrainingInquiry(inquiry: McTrainingInquiry, website = '') {
  return createInquiry({ type: 'McTraining', ...inquiry, website })
}

export function createRisktvaanMcInquiry(inquiry: RisktvaanMcInquiry, website = '') {
  return createInquiry({ type: 'RisktvaanMc', ...inquiry, website })
}
