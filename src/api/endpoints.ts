// The endpoint registry: the ONE place endpoints live (API-LAYER §1, ADR-003, ADR-006, ADR-011).
// All 112 endpoints of Combined Spec v2.0 §6a–6t, keyed as in docs/reference/spec-<module>.md.
// - Paths are copied from the spec minus its /api/v1 prefix (ADR-026: no versioning; the gateway adds /api), query hint included.
// - `live: true` once the backend ships an endpoint (hybrid mode then sends it over HTTP).
// - `// TODO types: C<nn>`: Req is `Todo` and Res is `unknown` until that card writes types/<module>.ts.
// - Comment format: `#<spec row> <roles> <tag>`.
import { def, defineRegistry } from './def';
import type { NoBody } from './def';
import type {
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  LoginResponse,
  LogoutRequest,
  RefreshRequest,
  RefreshResponse,
  RegisterDeviceRequest,
  ResetPasswordRequest,
} from './types/auth';
import type {
  Badges,
  BadgesQuery,
  ChildSummary,
  CmsConfigQuery,
  CmsConfigWire,
  Preferences,
  Profile,
  PublicConfig,
  UpdatePreferencesRequest,
  UpdateProfileRequest,
  UpdateProfileResponse,
} from './types/config';
import type { FileLink, UploadFileRequest, UploadFileResponse } from './types/files';
import type { PayFeesRequest, PaymentResult, ReceiptLink, SaveCardRequest, SaveCardResponse, SavedCard, StudentFees } from './types/fees';
import type { SlipResponseQuery, SlipResponseRequest, SlipResponseResult, StudentSlips } from './types/slips';
import type { BookMeetingRequest, BookMeetingResponse, StudentMeetings } from './types/meetings';
import type { CreateDocumentRequest, CreateDocumentResponse, DocumentDownload, DocumentRequests } from './types/documentRequests';
import type { HelpContent, SupportRequestBody, SupportRequestResponse } from './types/help';
import type {
  AddPickupRequest,
  MedicalUpdateCreated,
  PickupCreated,
  RequestMedicalUpdate,
  StudentProfile,
} from './types/profiles';
import type { Library } from './types/library';
import type {
  AnnouncementCreateRequest,
  AnnouncementCreateResponse,
  AnnouncementsPage,
  AnnouncementsQuery,
} from './types/announcements';
import type {
  ConductClassNotes,
  ConductCreateRequest,
  ConductCreateResponse,
  ConductForClassQuery,
  ConductNotes,
  ConductQuery,
  ConductReplyRequest,
  ConductReplyResponse,
} from './types/conduct';
import type {
  ClassMaterialsResponse,
  CreateMaterialRequest,
  CreateMaterialResponse,
  MaterialsQuery,
  MaterialsResponse,
  MaterialViewsResponse,
  UpdateMaterialRequest,
  UpdateMaterialResponse,
} from './types/materials';
import type { StudentHomeResponse, TeacherHome } from './types/home';
import type { NotificationsPage, NotificationsQuery } from './types/notifications';
import type { TimetableQuery, TimetableWeek } from './types/timetable';
import type { CalendarQuery, CalendarRange } from './types/calendar';
import type {
  AddAgendaNoteRequest,
  AddAgendaNoteResponse,
  CreateAgendaEntryRequest,
  CreateAgendaEntryResponse,
  AgendaQuery,
  AgendaWeek,
  ClassAgendaWeek,
  RemindUnsignedRequest,
  RemindUnsignedResponse,
  SignAgendaRequest,
  SignAgendaResponse,
} from './types/agenda';
import type { LessonLogQuery, LessonLogResponse, SaveLessonRequest, SaveLessonResponse } from './types/lessonLog';
import type {
  AttendanceQuery,
  AttendanceSummary,
  ExcuseRequest,
  ExcuseResponse,
  RollCallQuery,
  RollCallResponse,
  SaveRollCallRequest,
  SaveRollCallResponse,
} from './types/attendance';
import type {
  AutoGradeResponse,
  CreateExamRequest,
  SaveExamResponse,
  SwapDecisionBody,
  SwapRequestsResponse,
  UpdateExamRequest,
  ExamSubmissionsResponse,
  ExamTimetable,
  ExamTimetableQuery,
  InvigilationsQuery,
  InvigilationsResponse,
  PublishExamResponse,
  SwapCandidatesResponse,
  SwapRequest,
  SwapRequestBody,
  TeacherExamDetail,
  TeacherExamsQuery,
  TeacherExamsResponse,
  UploadPaperRequest,
  UploadPaperResponse,
} from './types/exams';
import type { ReportExport, ReportsQuery, TeacherReports } from './types/reports';
import type {
  ClassHomeworkList,
  CreateHomeworkRequest,
  CreateHomeworkResponse,
  HandInRequest,
  HandInResponse,
  HomeworkDetail,
  HomeworkDetailQuery,
  RemindRequest,
  RemindResponse,
  RequestRedoRequest,
  ReviewSubmissionRequest,
  ReviewSubmissionResponse,
  StudentHomeworkList,
  StudentHomeworkQuery,
  StudentSubmission,
  TeacherHomeworkDetail,
} from './types/homework';
import type {
  AssessmentDetail,
  ClassGradebook,
  CreateAssessmentRequest,
  CreatedAssessment,
  ExportQuery,
  GradebookQuery,
  GradesQuery,
  PublishAssessmentRequest,
  PublishAssessmentResponse,
  SetScoreRequest,
  SetScoreResponse,
  StudentGrades,
  SubjectGrades,
  UpdateAssessmentRequest,
  UpdatedAssessment,
} from './types/grades';
import type { ClassDetail, ClassDetailQuery, TeacherClassesQuery, TeacherClassesResponse } from './types/teacherClasses';
import type {
  AcknowledgeReportCardRequest,
  AcknowledgeReportCardResponse,
  ClassReportCards,
  ClassReportCardsQuery,
  ReportCard,
  ReportCardList,
  ReportCardPdf,
  SubmitReportCardResponse,
  UpdateCommentsRequest,
  UpdateCommentsResponse,
} from './types/reportCards';
import type {
  ConversationsPage,
  ConversationsQuery,
  MessagesPage,
  MessagesQuery,
  SendMessageRequest,
  SendMessageResponse,
  StartConversationRequest,
  StartConversationResponse,
} from './types/messaging';

export const endpoints = defineRegistry({
  // §6a
  auth: {
    // #1 anon
    login: def<LoginRequest, LoginResponse>()({ method: 'POST', path: '/auth/login', live: false, auth: false }),
    // #2 anon NEW
    refresh: def<RefreshRequest, RefreshResponse>()({ method: 'POST', path: '/auth/refresh', live: false, auth: false }),
    // #3 any
    logout: def<LogoutRequest, void>()({ method: 'POST', path: '/auth/logout', live: false }),
    // #4 anon
    forgotPassword: def<ForgotPasswordRequest, ForgotPasswordResponse>()({ method: 'POST', path: '/auth/forgot-password', live: false, auth: false }),
    // #5 anon
    resetPassword: def<ResetPasswordRequest, void>()({ method: 'POST', path: '/auth/reset-password', live: false, auth: false }),
    // #6 any
    changePassword: def<ChangePasswordRequest, void>()({ method: 'POST', path: '/auth/change-password', live: false }),
    // #7 any NEW
    registerDevice: def<RegisterDeviceRequest, void>()({ method: 'PUT', path: '/me/devices', live: false }),
  },

  // §6b
  config: {
    // #8 SPT
    cms: def<NoBody, CmsConfigWire, CmsConfigQuery>()({ method: 'GET', path: '/cms/config?role=&locale=', live: false, etag: true }),
    // No token: school name, logo and languages for the sign-in screen (C40)
    cmsPublic: def<NoBody, PublicConfig>()({ method: 'GET', path: '/cms/config/public', live: false, auth: false }),
    // #9 SPT CHANGED
    badges: def<NoBody, Badges, BadgesQuery>()({ method: 'GET', path: '/badges?studentId=', live: false, available: false }),
    // #10 SPT
    profile: def<NoBody, Profile>()({ method: 'GET', path: '/me/profile', live: false }),
    // #11 SPT
    updateProfile: def<UpdateProfileRequest, UpdateProfileResponse>()({ method: 'PATCH', path: '/me/profile', live: false }),
    // #12 SPT
    preferences: def<NoBody, Preferences>()({ method: 'GET', path: '/me/preferences', live: false }),
    // #13 SPT CHANGED
    updatePreferences: def<UpdatePreferencesRequest, Preferences>()({ method: 'PATCH', path: '/me/preferences', live: false }),
    // #14 P
    children: def<NoBody, ChildSummary[]>()({ method: 'GET', path: '/me/children', live: false }),
  },

  // §6c
  home: {
    // #15 SP CHANGED (parent-only keys omitted for students)
    student: def<NoBody, StudentHomeResponse>()({ method: 'GET', path: '/students/{studentId}/home', live: false, available: false }),
    // #16 T
    teacher: def<NoBody, TeacherHome>()({ method: 'GET', path: '/teachers/me/home?date=', live: false, available: false }),
  },

  // §6d
  timetable: {
    // #17 SPT CHANGED · weekOf must be a Monday (400); stale after 1 h
    week: def<NoBody, TimetableWeek, TimetableQuery>()({ method: 'GET', path: '/timetable?studentId=&weekOf=', live: false }),
  },

  // §6d
  calendar: {
    // #18 SPT CHANGED · one request per month; P without studentId = all children
    range: def<NoBody, CalendarRange, CalendarQuery>()({ method: 'GET', path: '/calendar?from=&to=&studentId=', live: false }),
  },

  // §6e
  announcements: {
    // #19 SPT CHANGED · S: school + own class; P: union over children; T: mine=true incl. scheduled
    list: def<NoBody, AnnouncementsPage, AnnouncementsQuery>()({ method: 'GET', path: '/announcements?studentId=&mine=&page=&pageSize=', live: false }),
    // #20 T CHANGED · 403 when the audience has a class not assigned
    create: def<AnnouncementCreateRequest, AnnouncementCreateResponse>()({ method: 'POST', path: '/announcements', live: false }),
  },

  // §6e
  notifications: {
    // #21 SPT
    list: def<NoBody, NotificationsPage, NotificationsQuery>()({ method: 'GET', path: '/notifications?page=&pageSize=', live: false }),
    // #22 SPT · 204
    markRead: def<NoBody, void>()({ method: 'POST', path: '/notifications/{id}/read', live: false }),
    // #23 SPT · 204
    markAllRead: def<NoBody, void>()({ method: 'POST', path: '/notifications/read-all', live: false }),
  },

  // §6f
  messaging: {
    // #24 SPT CHANGED · P: the active child's threads · T: all their threads
    conversations: def<NoBody, ConversationsPage, ConversationsQuery>()({ method: 'GET', path: '/conversations?studentId=&page=', live: false }),
    // #25 SPT · 201, the existing thread if there is one · 403 not a teacher of the class / not linked
    startConversation: def<StartConversationRequest, StartConversationResponse>()({ method: 'POST', path: '/conversations', live: false }),
    // #26 participant · `before` cursor · opening sets last_read_at (ConversationRead)
    messages: def<NoBody, MessagesPage, MessagesQuery>()({ method: 'GET', path: '/conversations/{id}/messages?before=&after=&limit=', live: false }),
    // #27 participant · Idempotency-Key · 400 empty / > 2000 chars · 429 above 30 per minute
    send: def<SendMessageRequest, SendMessageResponse>()({ method: 'POST', path: '/conversations/{id}/messages', live: false, idempotent: true }),
  },

  // §6g
  files: {
    // #28 any
    upload: def<UploadFileRequest, UploadFileResponse>()({ method: 'POST', path: '/files', live: false, multipart: true }),
    // #29 FileAccess
    get: def<NoBody, FileLink>()({ method: 'GET', path: '/files/{fileId}', live: false }),
  },

  // §6h
  homework: {
    // #30 SP
    forStudent: def<NoBody, StudentHomeworkList, StudentHomeworkQuery>()({ method: 'GET', path: '/students/{studentId}/homework?termId=', live: false }),
    // #31 SPT CHANGED · S/P typed (C16); the teacher variant is `teacherDetail` (same path, other shape, ADR-041)
    detail: def<NoBody, HomeworkDetail, HomeworkDetailQuery>()({ method: 'GET', path: '/homework/{homeworkId}?studentId=', live: false }),
    // #31 T (ADR-041): the teacher's summary of one homework
    teacherDetail: def<NoBody, TeacherHomeworkDetail>()({ method: 'GET', path: '/homework/{homeworkId}', live: false }),
    // NEW (C43) T · 204 · 409 HOMEWORK_HAS_SUBMISSIONS: only homework nobody handed in. There is no edit endpoint (ADR-054)
    delete: def<NoBody, void>()({ method: 'DELETE', path: '/homework/{homeworkId}', live: false }),
    // #32 T · 403 CLASS_NOT_ASSIGNED
    forClass: def<NoBody, ClassHomeworkList>()({ method: 'GET', path: '/classes/{classId}/homework', live: false }),
    // #33 T · 201 · 422 field errors
    create: def<CreateHomeworkRequest, CreateHomeworkResponse>()({ method: 'POST', path: '/homework', live: false, idempotent: true }),
    // #34 S
    handIn: def<HandInRequest, HandInResponse>()({ method: 'POST', path: '/homework/{homeworkId}/submissions', live: false, idempotent: true }),
    // #35 T
    studentSubmission: def<NoBody, StudentSubmission>()({ method: 'GET', path: '/homework/{homeworkId}/students/{studentId}', live: false }),
    // #36 T · 422 mark out of range
    review: def<ReviewSubmissionRequest, ReviewSubmissionResponse>()({ method: 'PUT', path: '/submissions/{submissionId}/review', live: false }),
    // #37 T NEW · 404 when that hand-in is not active (ADR-041)
    requestRedo: def<RequestRedoRequest>()({ method: 'POST', path: '/submissions/{submissionId}/redo', live: false }),
    // #38 T · 202 · 409 none pending · 429 limit
    remind: def<RemindRequest, RemindResponse>()({ method: 'POST', path: '/homework/{homeworkId}/reminders', live: false }),
  },

  // §6i
  grades: {
    // #39 SPT
    forStudent: def<NoBody, StudentGrades, GradesQuery>()({ method: 'GET', path: '/students/{studentId}/grades?termId=', live: false }),
    // #40 SPT
    subject: def<NoBody, SubjectGrades, GradesQuery>()({ method: 'GET', path: '/students/{studentId}/grades/{subjectId}?termId=', live: false }),
  },

  // §6i
  gradebook: {
    // #41 T
    forClass: def<NoBody, ClassGradebook, GradebookQuery>()({ method: 'GET', path: '/classes/{classId}/gradebook?classCourseId=&termId=', live: false }),
    // #42 T · 201 draft; 409 TERM_LOCKED / ASSESSMENT_TITLE_EXISTS, 422 ASSESSMENT_WEIGHT_BUDGET_EXCEEDED (ADR-039)
    createAssessment: def<CreateAssessmentRequest, CreatedAssessment>()({ method: 'POST', path: '/classes/{classId}/assessments', live: false }),
    // #43 T
    assessment: def<NoBody, AssessmentDetail>()({ method: 'GET', path: '/assessments/{id}', live: false }),
    // #44 T · 422 MAX_BELOW_SCORE / ASSESSMENT_WEIGHT_BUDGET_EXCEEDED, 409 TERM_LOCKED
    updateAssessment: def<UpdateAssessmentRequest, UpdatedAssessment>()({ method: 'PATCH', path: '/assessments/{id}', live: false, available: false }),
    // #45 T · 204, drafts only (409 NOT_A_DRAFT)
    deleteAssessment: def<NoBody, void>()({ method: 'DELETE', path: '/assessments/{id}', live: false, available: false }),
    // #46 T · 422 SCORE_OUT_OF_RANGE, 409 TERM_LOCKED / SCORE_CONFLICT
    setScore: def<SetScoreRequest, SetScoreResponse>()({ method: 'PUT', path: '/assessments/{id}/scores/{studentId}', live: false }),
    // #47 T · 422 ASSESSMENT_NO_SCORES, 409 REPORT_CARD_LOCKED
    publish: def<PublishAssessmentRequest, PublishAssessmentResponse>()({ method: 'POST', path: '/assessments/{id}/publish', live: false }),
    // #48 T CHANGED (C43) · the response IS the CSV file (text/csv); the app saves it and shares it
    export: def<NoBody, string, ExportQuery>()({ method: 'GET', path: '/assessments/{id}/export?format=csv', live: false, text: true }),
  },


  // §6j
  reportCards: {
    // #49 SP
    forStudent: def<NoBody, ReportCardList>()({ method: 'GET', path: '/students/{studentId}/report-cards', live: false }),
    // #50 SPT CHANGED (teachers get `edit` on the same snapshot, ADR-040)
    detail: def<NoBody, ReportCard>()({ method: 'GET', path: '/report-cards/{reportCardId}', live: false }),
    // #51 SPT CHANGED
    pdf: def<NoBody, ReportCardPdf>()({ method: 'GET', path: '/report-cards/{reportCardId}/pdf', live: false }),
    // #52 P · 409 already acknowledged, 422 not released
    acknowledge: def<AcknowledgeReportCardRequest, AcknowledgeReportCardResponse>()({
      method: 'POST',
      path: '/report-cards/{reportCardId}/acknowledge',
      live: false,
    }),
    // #53 T · 403 CLASS_NOT_ASSIGNED (ADR-040)
    forClass: def<NoBody, ClassReportCards, ClassReportCardsQuery>()({ method: 'GET', path: '/classes/{classId}/report-cards?termId=', live: false }),
    // #54 TH CHANGED · 403 homeroom fields from a subject teacher, 409 submitted/approved
    updateComments: def<UpdateCommentsRequest, UpdateCommentsResponse>()({
      method: 'PATCH',
      path: '/report-cards/{reportCardId}/comments',
      live: false,
    }),
    // #55 TH CHANGED · 422 blank comment / unpublished marks, 409 already submitted
    submit: def<NoBody, SubmitReportCardResponse>()({ method: 'POST', path: '/report-cards/{reportCardId}/submit', live: false }),
  },

  // §6k
  exams: {
    // #56 SPT CHANGED · S/P session shape, T item list; Add to calendar / Remind me are local
    timetable: def<NoBody, ExamTimetable, ExamTimetableQuery>()({ method: 'GET', path: '/exam-timetable?studentId=&termId=', live: false }),
    // #58 T(author) CHANGED · 409 already submitted
    uploadPaper: def<UploadPaperRequest, UploadPaperResponse>()({ method: 'POST', path: '/exam-timetable/{itemId}/paper', live: false }),
    // #62 T
    list: def<NoBody, TeacherExamsResponse, TeacherExamsQuery>()({ method: 'GET', path: '/exams?termId=', live: false }),
    // #63 T · 201 draft · 422 field errors · 403 CLASS_NOT_ASSIGNED
    create: def<CreateExamRequest, SaveExamResponse>()({ method: 'POST', path: '/exams', live: false }),
    // C44 · draft only (409), term and course fixed, 200 {id,status}
    update: def<UpdateExamRequest, SaveExamResponse>()({ method: 'PUT', path: '/exams/{id}', live: false }),
    // #64 T
    detail: def<NoBody, TeacherExamDetail>()({ method: 'GET', path: '/exams/{id}', live: false }),
    // #65 T · 409 not draft · 422 missing questions or answer key
    publish: def<NoBody, PublishExamResponse>()({ method: 'POST', path: '/exams/{id}/publish', live: false }),
    // #66 T · MCQ only · O-1
    autoGrade: def<NoBody, AutoGradeResponse>()({ method: 'POST', path: '/exams/{id}/auto-grade', live: false, available: false }),
    // #67 T · O-1
    submissions: def<NoBody, ExamSubmissionsResponse>()({ method: 'GET', path: '/exams/{id}/submissions', live: false, available: false }),
  },

  // §6k
  invigilation: {
    // #57 T
    mine: def<NoBody, InvigilationsResponse, InvigilationsQuery>()({ method: 'GET', path: '/teachers/me/invigilations?termId=', live: false }),
    // #59 T
    swapCandidates: def<NoBody, SwapCandidatesResponse>()({ method: 'GET', path: '/invigilations/{dutyId}/swap-candidates', live: false }),
    // #60 T · 201 pending
    requestSwap: def<SwapRequestBody, SwapRequest>()({ method: 'POST', path: '/invigilations/{dutyId}/swap-requests', live: false }),
    // #61 T(owner) · pending only
    updateSwap: def<SwapRequestBody, SwapRequest>()({ method: 'PUT', path: '/swap-requests/{id}', live: false }),
    // C44 T · {incoming, outgoing}
    mySwaps: def<NoBody, SwapRequestsResponse>()({ method: 'GET', path: '/teachers/me/swap-requests', live: false }),
    // C44 T · a participant only (404 otherwise)
    swapDetail: def<NoBody, SwapRequest>()({ method: 'GET', path: '/swap-requests/{id}', live: false }),
    // C44 T · the requested colleague only; 409 on a stale revision or a closed request
    decideSwap: def<SwapDecisionBody, SwapRequest>()({ method: 'POST', path: '/swap-requests/{id}/colleague-decision', live: false }),
    // C44 T · the owner, pending only
    cancelSwap: def<NoBody, SwapRequest>()({ method: 'POST', path: '/swap-requests/{id}/cancel', live: false }),
  },

  // §6l
  attendance: {
    // #68 SPT · pendingAlerts for parents only
    forStudent: def<NoBody, AttendanceSummary, AttendanceQuery>()({ method: 'GET', path: '/students/{studentId}/attendance?termId=', live: false }),
    // #69 T · 403 CLASS_NOT_ASSIGNED
    rollCall: def<NoBody, RollCallResponse, RollCallQuery>()({ method: 'GET', path: '/classes/{classId}/attendance?date=&period=', live: false }),
    // #70 T NEW · 422 future period, 403 CLASS_NOT_ASSIGNED; absent/late alert the parents
    saveRollCall: def<SaveRollCallRequest, SaveRollCallResponse, RollCallQuery>()({ method: 'PUT', path: '/classes/{classId}/attendance?date=&period=', live: false }),
    // #71 P CHANGED · 409 EXCUSE_ALREADY_REVIEWED
    excuse: def<ExcuseRequest, ExcuseResponse>()({ method: 'POST', path: '/attendance-records/{id}/excuse', live: false }),
  },

  // §6m
  agenda: {
    // #72 SP · prefetch the previous week; students never get signature.note
    forStudent: def<NoBody, AgendaWeek, AgendaQuery>()({ method: 'GET', path: '/students/{studentId}/agenda?weekOf=', live: false }),
    // #73 P CHANGED · 409 already signed, 422 future date or no entries
    sign: def<SignAgendaRequest, SignAgendaResponse>()({
      method: 'POST',
      path: '/students/{studentId}/agenda/signatures',
      live: false,
      idempotent: true,
    }),
    // #74 T CHANGED · subject teachers see their subject only; `signatures` for the homeroom teacher
    forClass: def<NoBody, ClassAgendaWeek, AgendaQuery>()({ method: 'GET', path: '/classes/{classId}/agenda?weekOf=', live: false, available: false }),
    // #75 T NEW · 201; the Add entry sheet calls only the parts that are filled in
    // #63 T NEW (C43) · 201; lesson + homework + parent note + remark in one call, idempotent
    createEntry: def<CreateAgendaEntryRequest, CreateAgendaEntryResponse>()({ method: 'POST', path: '/classes/{classId}/agenda/entries', live: false, idempotent: true }),
    addNote: def<AddAgendaNoteRequest, AddAgendaNoteResponse>()({ method: 'POST', path: '/classes/{classId}/agenda/notes', live: false, idempotent: true }),
    // #76 H · 202; past days only; 409 nothing to remind, 429
    remind: def<RemindUnsignedRequest, RemindUnsignedResponse>()({ method: 'POST', path: '/classes/{classId}/agenda/reminders', live: false, available: false }),
  },

  // §6m
  lessonLog: {
    // #77 T
    list: def<NoBody, LessonLogResponse, LessonLogQuery>()({ method: 'GET', path: '/teachers/me/lesson-log?from=&to=', live: false }),
    // #78 T CHANGED · upsert; 422 lesson not finished or term locked
    save: def<SaveLessonRequest, SaveLessonResponse>()({ method: 'PUT', path: '/classes/{classId}/lessons/{date}/{period}', live: false }),
  },

  // §6n
  materials: {
    // #79 SP CHANGED
    forStudent: def<NoBody, MaterialsResponse, MaterialsQuery>()({
      method: 'GET',
      path: '/students/{studentId}/materials?view=&subjectId=&before=',
      live: false,
    }),
    // #80 SPT · 204
    markViewed: def<NoBody, void>()({ method: 'POST', path: '/materials/{materialId}/views', live: false }),
    // #81 T · all three sections at once
    forClass: def<NoBody, ClassMaterialsResponse>()({ method: 'GET', path: '/classes/{classId}/materials', live: false }),
    // #82 T CHANGED · 201; JSON with a fileId (no multipart)
    create: def<CreateMaterialRequest, CreateMaterialResponse>()({ method: 'POST', path: '/materials', live: false }),
    // #83 T · any of {title, section, hidden}
    update: def<UpdateMaterialRequest, UpdateMaterialResponse>()({ method: 'PATCH', path: '/materials/{materialId}', live: false }),
    // #84 T · 204
    remove: def<NoBody, void>()({ method: 'DELETE', path: '/materials/{materialId}', live: false }),
    // #85 T CHANGED · Seen by
    views: def<NoBody, MaterialViewsResponse>()({ method: 'GET', path: '/materials/{materialId}/views', live: false }),
  },

  // §6n
  library: {
    // #86 S
    forStudent: def<NoBody, Library>()({ method: 'GET', path: '/students/{studentId}/library', live: false }),
  },

  // §6o
  conduct: {
    // #87 SP · summary covers the whole term; acknowledged/replySent for parents only
    forStudent: def<NoBody, ConductNotes, ConductQuery>()({ method: 'GET', path: '/students/{studentId}/conduct-notes?termId=', live: false }),
    // #88 T · own notes + all staff notes for homeroom students
    forClass: def<NoBody, ConductClassNotes, ConductForClassQuery>()({ method: 'GET', path: '/conduct-notes?classId=&termId=', live: false }),
    // #89 T · notifyParent defaults by type · 403 CLASS_NOT_ASSIGNED
    create: def<ConductCreateRequest, ConductCreateResponse>()({ method: 'POST', path: '/conduct-notes', live: false }),
    // #90 P · 204
    acknowledge: def<NoBody, void>()({ method: 'POST', path: '/conduct-notes/{id}/acknowledge', live: false }),
    // #91 P · 201; teacher authors only · 409 positive or archived note · Idempotency-Key (spec §1.2: message sends)
    reply: def<ConductReplyRequest, ConductReplyResponse>()({ method: 'POST', path: '/conduct-notes/{id}/reply', live: false, idempotent: true }),
  },

  // §6p
  fees: {
    // #92 SP
    forStudent: def<NoBody, StudentFees>()({ method: 'GET', path: '/students/{studentId}/fees', live: false }),
    // #93 P NEW · 201 (the gateway's token only, never the card number)
    saveCard: def<SaveCardRequest, SaveCardResponse>()({ method: 'POST', path: '/me/cards', live: false }),
    // GET /me/cards: direct API only, no gateway route (API-DRIFT §3, ADR-054). The cards also come in #92 `savedCards`.
    cards: def<NoBody, SavedCard[]>()({ method: 'GET', path: '/me/cards', live: false, available: false }),
    // DELETE /me/cards/{id}: direct API only (ADR-054). Mock builds can remove a card; live builds hide the button.
    deleteCard: def<NoBody, void>()({ method: 'DELETE', path: '/me/cards/{savedCardId}', live: false, available: false }),
    // #94 P CHANGED · 201 · 402 declined · 409 already paid
    pay: def<PayFeesRequest, PaymentResult>()({ method: 'POST', path: '/students/{studentId}/payments', live: false, idempotent: true }),
    // #95 SP CHANGED (short-lived PDF link)
    receipt: def<NoBody, ReceiptLink>()({ method: 'GET', path: '/payments/{receiptId}/receipt', live: false }),
  },

  // §6q
  slips: {
    // #96 P
    forStudent: def<NoBody, StudentSlips>()({ method: 'GET', path: '/students/{studentId}/permission-slips', live: false }),
    // #97 P · 409 already answered · 422 past the deadline
    respond: def<SlipResponseRequest, SlipResponseResult, SlipResponseQuery>()({ method: 'POST', path: '/permission-slips/{slipId}/response?studentId=', live: false }),
  },

  // §6q
  meetings: {
    // #98 P
    forStudent: def<NoBody, StudentMeetings>()({ method: 'GET', path: '/students/{studentId}/meetings', live: false }),
    // #99 P · 201 · moves the booking with the same teacher and child · 409 taken, clash or booking closed
    book: def<BookMeetingRequest, BookMeetingResponse>()({ method: 'POST', path: '/meetings/bookings', live: false }),
    // #100 P · 204 · 409 once the event has started
    cancel: def<NoBody, void>()({ method: 'DELETE', path: '/meetings/bookings/{bookingId}', live: false }),
  },

  // §6q
  documentRequests: {
    // #101 P · all the parent's children
    list: def<NoBody, DocumentRequests>()({ method: 'GET', path: '/document-requests', live: false }),
    // #102 P · 201 · 400 type, language or copies (1–10)
    create: def<CreateDocumentRequest, CreateDocumentResponse>()({ method: 'POST', path: '/document-requests', live: false }),
    // Ready PDF: direct API only, no gateway route (API-DRIFT §3, ADR-054). 409 DOCUMENT_NOT_READY
    download: def<NoBody, DocumentDownload>()({ method: 'GET', path: '/document-requests/{requestId}/download', live: false, available: false }),
  },

  // §6r
  profiles: {
    // #103 SP CHANGED (health and pickups for parents only)
    student: def<NoBody, StudentProfile>()({ method: 'GET', path: '/students/{studentId}/profile', live: false }),
    // #104 P · 201 · 409 MEDICAL_REVIEW_OPEN
    requestMedicalUpdate: def<RequestMedicalUpdate, MedicalUpdateCreated>()({ method: 'POST', path: '/students/{studentId}/medical-update-requests', live: false }),
    // #105 P · 201 · 400 fields · 409 PICKUP_DUPLICATE
    addPickup: def<AddPickupRequest, PickupCreated>()({ method: 'POST', path: '/students/{studentId}/authorized-pickups', live: false }),
    // #106 P · 204 · 404 → the app refetches the profile
    removePickup: def<NoBody, void>()({ method: 'DELETE', path: '/students/{studentId}/authorized-pickups/{pickupId}', live: false }),
  },

  // §6s
  teacherClasses: {
    // #107 T CHANGED · filter = today | all | {gradeCode} · 400 unknown filter
    list: def<NoBody, TeacherClassesResponse, TeacherClassesQuery>()({ method: 'GET', path: '/teachers/me/classes?filter=&termId=', live: false }),
    // #108 T · 403 CLASS_NOT_ASSIGNED · 404 unknown class
    detail: def<NoBody, ClassDetail, ClassDetailQuery>()({ method: 'GET', path: '/classes/{classId}?date=&classCourseId=', live: false }),
  },

  // §6s
  reports: {
    // #109 T
    teacher: def<NoBody, TeacherReports, ReportsQuery>()({ method: 'GET', path: '/teachers/me/reports?termId=&classId=', live: false, available: false }),
    // #110 T CHANGED
    export: def<NoBody, ReportExport, ReportsQuery>()({ method: 'GET', path: '/teachers/me/reports/export?termId=&classId=', live: false, available: false }),
  },

  // §6t
  help: {
    // #111 SPT CHANGED (Accept-Language)
    get: def<NoBody, HelpContent>()({ method: 'GET', path: '/help', live: false, available: false }),
    // #112 T · 429
    contactSupport: def<SupportRequestBody, SupportRequestResponse>()({ method: 'POST', path: '/support-requests', live: false, available: false }),
  },
});

export type Endpoints = typeof endpoints;
export type EndpointModule = keyof Endpoints;
