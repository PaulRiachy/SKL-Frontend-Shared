# Spec §8: PostgreSQL data model

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` (pdftotext raw mode, headings added). The PDF is the authority; fix this extract if it disagrees.

## 8. PostgreSQL data model

Main tables (all keys uuid ; timestamps timestamptz ; school dates date ; bell times time ). Identity tables ( AspNetUsers …) hold users; users.preferences jsonb .

Area People & links

Tables · key constraints and indexes
students (user_id, student_no, class_id) · guardian_links (parent_user_id, student_id, is_primary) · teachers · refresh_tokens (user_id, token_hash, family_id, expires_at, revoked_at) · devices (user_id, push_token, platform, locale)

School structure

academic_years , terms (release dates, is_locked) · classes (grade_code, group, homeroom_teacher_id) · subjects · subject_coefficients (grade_code, subject_id, coefficient) · teaching_assignments (teacher_id, class_id, subject_id, year) · school_settings (rank_visible_to_students, mention thresholds) · cms_config (role, locale, version, jsonb)

Timetable & calendar

timetable_slots (class, term, weekday, period, start, end, subject, teacher, room, online_url) · timetable_changes · bell_breaks · calendar_events (school or class, type, date, start)

Lessons & agenda

lessons (class, date, period, subject, teacher, chapter, covered, reviewed_at) UNIQUE (class_id, date, period) · agenda_notes · agenda_signatures (student_id, date, signer_name, signed_by_user_id, image_file_id, note) UNIQUE (student_id, date)

Homework

homework (class, subject, teacher, title, instructions, due_at, max_mark, reminder_sent_at) · submissions (homework_id, student_id, submitted_at, late, mark, feedback, marked_at, archived_at, redo_reason) UNIQUE (homework_id, student_id) WHERE archived_at IS NULL · submission_files

Grades

assessments (class, subject, term, type, max_score, weight_pct, status, source, exam_id) · scores (assessment_id, student_id, score, is_absent, feedback) · subject_term_averages , term_averages (average, rank, class_size; written on publish)

Report cards

report_cards (student, term, status, version, subject_comments jsonb, homeroom_comment, conduct, effort, approved_by, released_at, snapshot jsonb, pdf_rank_file_id, pdf_norank_file_id) · report_card_acks

Exams

exam_sessions , exam_session_items (subject, date, start, end, syllabus), exam_seats (item, student, room, seat), exam_rules , official_exams · invigilation_duties , swap_requests , exam_papers · teacher module: exams , exam_files , exam_submissions

Attendance

attendance_records (student, date, period, status, minutes_late, recorded_by) UNIQUE (student_id, date, period) · attendance_excuses (record_id, reason_code, note, file_id, status, reviewed_by)

Conduct

conduct_notes (student, author, author_role, type, category, text, parent_notified, acknowledged_at, reply_message_id) · term_conduct filled from report-card conduct

Materials & files

files (owner_user_id, purpose, storage_key, content_type, size, captions_key, used_at) · materials (class, lesson_id, section, kind, category, title, file_id, url, hidden, posted_at) INDEX (class_id, posted_at DESC) · material_views (material_id, user_id, role, first_seen_at) UNIQUE · library_books

Communication

conversations (about_student_id) · conversation_members (last_read_at) · messages (client_key UNIQUE per sender) · announcements (scope, class_ids, include_students, include_parents, scheduled_at, published_at) INDEX (class_id, published_at DESC) · announcement_files · notifications (user, student_id, type, title, text, target jsonb, read_at) INDEX (user_id, created_at DESC)

Finance & parent services

fee_items (student, category, title, amount, due_date, status, source_slip_id) · payments (idempotency_key UNIQUE, method, status, gateway_ref, recorded_by) · payment_items · saved_cards (gateway token only) · receipts · permission_slips , slip_responses · meeting_events , meeting_bookings UNIQUE (event, teacher, slot_time) and UNIQUE (event, parent, slot_time) · document_requests · student_health , emergency_contacts , authorized_pickups , medical_update_requests · faqs , support_requests
