export type ContactDetails = {
  fullName: string
  phone: string
  email: string
  message: string
}

export type TestLessonRequest = ContactDetails & {
  experience: '' | 'beginner' | 'private-practice' | 'previous-lessons'
  preferredTimes: string
}

export type McTrainingInquiry = ContactDetails & {
  licence: McLicence
  experience: string
  preferredTimes: string
}

export type McLicence = '' | 'A1' | 'A2' | 'A' | 'unsure'

export type RisktvaanMcInquiry = ContactDetails & {
  licence: McLicence
  experience: string
  preferredTimes: string
}

export type InquiryType = 'TestLesson' | 'McTraining' | 'RisktvaanMc'

// Body for POST /api/inquiries. `website` is the hidden honeypot field and stays empty for real visitors.
export type CreateInquiryBody = {
  type: InquiryType
  fullName: string
  phone: string
  email: string
  licence?: string
  experience?: string
  preferredTimes?: string
  message?: string
  website?: string
}

// The API deliberately returns no id, so that a honeypot hit looks the same as a saved inquiry.
export type InquiryReceivedResponse = {
  status: 'received'
}
