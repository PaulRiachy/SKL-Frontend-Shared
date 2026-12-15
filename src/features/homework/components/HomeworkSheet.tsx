// #13 Homework sheet (spec-screens #13, prototype `openHw` / `renderHwSheet` @2059–2071).
// Top to bottom: subject + teacher (and the mark when marked), Due · Status · Handed in · Reminder, the
// redo reason (spec #37; the prototype has none), Instructions, Teacher feedback, the handed-in file(s).
// Student and still pending (to do / missing): AttachmentDropzone (camera, photos, files; up to 5 images/PDFs,
// ≤ 10 MB, photos compressed to ~2 MB by the picker) and "Submit work" ("Submit late" when missing, with
// the overdue warning). ONE hand-in, no replacing: the sheet says so above the button. The Idempotency-Key
// is kept for every retry of the same hand-in and renewed after success. 409 ALREADY_SUBMITTED (another
// device) shows the message and the refreshed sheet. Parents read only and can message the teacher (C24).
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { validateUpload, type LocalFile } from '../../../api/files';
import { useIdempotencyKey } from '../../../api/idempotency';
import type { HomeworkDetail, HomeworkSubmissionFile } from '../../../api/types/homework';
import { KeyValueCard, type KeyValueRow } from '../../../components/data-display/KeyValueCard';
import { FeedbackBlock } from '../../../components/domain/FeedbackBlock';
import { homeworkStatusBadge } from '../../../components/domain/HomeworkCard';
import { Callout } from '../../../components/feedback/Callout';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { useCopyContext } from '../../../hooks/useRole';
import { AttachmentDropzone, type AttachmentSource } from '../../../components/inputs/AttachmentDropzone';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { Icon } from '../../../components/primitives/Icon';
import { SubjectAvatar } from '../../../components/primitives/SubjectAvatar';
import { Text } from '../../../components/primitives/Text';
import { useLanguage } from '../../../i18n/I18nProvider';
import { PickerError, pickAttachment } from '../../../services/attachmentPicker';
import { useStudentScope } from '../../../hooks/useStudentScope';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { beirutDay, formatDay } from '../../../utils/dates';
import { formatNumber } from '../../../utils/format';
import { useHandIn, useHomeworkDetail } from '../api';

export interface HomeworkSheetProps {
  /** Open when set. */
  homeworkId: string | null;
  /** The student whose homework this is (students: themself; parents: the child). */
  studentId: string | undefined;
  /** Today in Beirut, for the due badge. */
  today: string;
  /** Parents: no hand-in. */
  readOnly?: boolean;
  onClose: () => void;
  /** C18: a handed-in file was tapped (opens the Material viewer). Absent = the rows are not buttons. */
  onOpenFile?: (files: HomeworkSubmissionFile[], index: number) => void;
  /** Parents (C24): opens the chat with the homework's teacher. Absent = no button. */
  onMessageTeacher?: (teacherUserId: string) => void;
}

/** One hand-in can carry several pages (photos and/or PDFs). The spec sends `fileIds: [...]` with no stated
 *  limit; 5 keeps a hand-in within a few uploads on a slow line (ADR-022). */
export const MAX_HANDIN_FILES = 5;

const isPending = (d: HomeworkDetail) => d.status === 'todo' || d.status === 'missing';

export function HomeworkSheet({ homeworkId, studentId, today, readOnly = false, onClose, onOpenFile, onMessageTeacher }: HomeworkSheetProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const detail = useHomeworkDetail(homeworkId ?? undefined, studentId);
  const data = detail.data && detail.data.id === homeworkId ? detail.data : undefined;
  const teacherUserId = data?.teacherUserId;
  // Skeleton only after 300 ms (CONVENTIONS), like Screen.
  const showSkeleton = useDelayedFlag(!!homeworkId && !data && !detail.isError);
  return (
    <BottomSheet
      visible={!!homeworkId}
      onClose={onClose}
      title={data?.title ?? t('homework.title')}
      testID="homeworkSheet"
      footer={
        data && homeworkId && isPending(data) && !readOnly ? undefined : (
          <View style={{ gap: theme.space[2] }}>
            {onMessageTeacher && teacherUserId ? (
              <Button
                label={t('homework.sheet.messageTeacher')}
                icon="message-circle"
                onPress={() => onMessageTeacher(teacherUserId)}
                testID="homeworkSheet.messageTeacher"
              />
            ) : null}
            <Button label={t('common.close')} variant="secondary" onPress={onClose} testID="homeworkSheet.closeButton" />
          </View>
        )
      }
    >
      {!homeworkId ? null : data ? (
        // Keyed: picked files and errors never carry over to another homework.
        <SheetBody key={homeworkId} detail={data} today={today} readOnly={readOnly} onDone={onClose} onOpenFile={onOpenFile} />
      ) : detail.isError ? (
        <ErrorState error={detail.error} compact onRetry={() => detail.refetch()} testID="homeworkSheet.error" />
      ) : (
        showSkeleton ? <Skeleton variant="card" count={2} testID="homeworkSheet.skeleton" /> : null
      )}
    </BottomSheet>
  );
}

function SheetBody({
  detail: d,
  today,
  readOnly,
  onDone,
  onOpenFile,
}: {
  detail: HomeworkDetail;
  today: string;
  readOnly: boolean;
  onDone: () => void;
  onOpenFile?: HomeworkSheetProps['onOpenFile'];
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const copy = useCopyContext();
  const toast = useToast();
  const idem = useIdempotencyKey();
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [error, setError] = useState<string | undefined>();
  // The sheet can be swiped away during an upload: the hand-in goes on, and its outcome is then told by a
  // toast (mutation-level callbacks run after unmount). While open, a failure shows inline only.
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );
  const handIn = useHandIn(d.id, {
    onSuccess: res => {
      haptics.light(); // §2.5: hand-in success
      idem.rotate();
      toast.show({
        tone: 'success',
        message: res.late ? t('homework.sheet.submittedLate', { teacher: d.teacher }) : t('homework.sheet.submitted'),
      });
      if (mounted.current) {
        onDone();
      }
    },
    onError: e => {
      haptics.error(); // §2.5: failed submit
      const message = t(errorMessageKey(e));
      if (isAppError(e) && e.code === 'ALREADY_SUBMITTED') {
        toast.show({ tone: 'info', message });
      } else if (mounted.current) {
        setError(message);
      } else {
        toast.show({ tone: 'error', message });
      }
    },
  });

  const pending = isPending(d);
  const canHandIn = pending && !readOnly;
  const missing = d.status === 'missing';
  // Parents (read-only): "Omar didn't hand this in." (prototype P `hwDetail` @3056).
  const scope = useStudentScope();
  const busy = handIn.isPending;
  const sub = d.submission;
  const badge = homeworkStatusBadge(
    { status: d.status, late: sub?.late ?? null, score: d.mark ?? null, maxScore: d.maxScore, dueAt: d.dueAt },
    today,
    language,
    t,
  );
  const day = (iso: string) => formatDay(beirutDay(iso), language, 'medium');

  const rows: KeyValueRow[] = [
    { key: 'due', label: t('homework.sheet.due'), value: day(d.dueAt) },
    { key: 'status', label: t('homework.sheet.status'), badge: { label: badge.label, tone: badge.tone, size: 'S' } },
  ];
  if (sub) {
    rows.push({
      key: 'handedIn',
      label: t('homework.sheet.handedIn'),
      value: `${day(sub.submittedAt)} · ${sub.late ? t('homework.late') : t('homework.onTime')}`,
    });
  }
  if (missing && d.reminderSentAt) {
    rows.push({ key: 'reminder', label: t('homework.sheet.reminder'), value: t('homework.sheet.reminderValue', { ...copy, date: day(d.reminderSentAt) }) });
  }

  const onPick = async (source: AttachmentSource) => {
    setError(undefined);
    try {
      const room = MAX_HANDIN_FILES - files.length;
      const picked = await pickAttachment(source, ['image', 'pdf'], room);
      if (picked.length === 0) {
        return;
      }
      // Too large / wrong type files are left out (with the reason); the others are kept.
      const firstInvalid = picked.map(f => validateUpload(f, 'submission')).find(Boolean);
      const ok = picked.filter(f => !validateUpload(f, 'submission'));
      if (firstInvalid) {
        setError(t(errorMessageKey(firstInvalid)));
      }
      setFiles(prev => {
        const known = new Set(prev.map(f => f.uri));
        return [...prev, ...ok.filter(f => !known.has(f.uri))].slice(0, MAX_HANDIN_FILES);
      });
    } catch (e) {
      setError(t(e instanceof PickerError && e.reason === 'cameraUnavailable' ? 'attachments.cameraDenied' : 'attachments.pickFailed'));
    }
  };

  const submit = () => {
    if (files.length === 0) {
      haptics.error();
      setError(t('homework.sheet.attachFirst'));
      return;
    }
    setError(undefined);
    // Same key on a retry after a failure (Submit stays enabled): never a double hand-in.
    handIn.mutate({ files, idempotencyKey: idem.key });
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <View style={[styles.row, { gap: theme.space[3] }]}>
        <SubjectAvatar code={d.subjectCode ?? (d.subject ?? '').slice(0, 2)} size={48} />
        <Text variant="bodySmall" color="textMuted" style={styles.grow}>
          {[d.subject, d.teacher].filter(Boolean).join(' · ')}
        </Text>
        {d.status === 'marked' && d.mark !== null ? (
          <View
            style={styles.end}
            accessible
            accessibilityLabel={
              d.maxScore
                ? t('homework.sheet.markA11y', { mark: formatNumber(d.mark, language), max: formatNumber(d.maxScore, language) })
                : t('homework.sheet.markA11yNoMax', { mark: formatNumber(d.mark, language) })
            }
            testID="homeworkSheet.mark"
          >
            <Text variant="title1" weight={800} tabular>
              {formatNumber(d.mark, language)}
              {d.maxScore ? (
                <Text variant="caption" color="textMuted" tabular>{`/${formatNumber(d.maxScore, language)}`}</Text>
              ) : null}
            </Text>
          </View>
        ) : null}
      </View>

      <KeyValueCard rows={rows} testID="homeworkSheet.details" />

      {readOnly && missing && scope.firstName ? (
        <Callout
          tone="danger"
          title={t('homework.sheet.notHandedIn_parent', { name: scope.firstName })}
          testID="homeworkSheet.notHandedIn"
        />
      ) : null}

      {pending && d.redo ? (
        <Callout tone="warning" icon="notebook-pen" title={t('homework.sheet.redoTitle')} text={d.redo.reason} testID="homeworkSheet.redo" />
      ) : null}

      <View style={{ gap: theme.space[2] }}>
        <Text variant="overline" color="textMuted" accessibilityRole="header">
          {t('homework.sheet.instructions')}
        </Text>
        <Card testID="homeworkSheet.instructions">
          <Text variant="body">{d.instructions}</Text>
        </Card>
      </View>

      {d.status === 'marked' && d.feedback ? (
        <View style={{ gap: theme.space[2] }}>
          <Text variant="overline" color="textMuted" accessibilityRole="header">
            {t('homework.sheet.teacherFeedback')}
          </Text>
          <FeedbackBlock author={d.feedbackBy ?? d.teacher} text={d.feedback} variant="sheet" testID="homeworkSheet.feedback" />
        </View>
      ) : null}

      {sub && sub.files.length > 0 ? (
        <View style={{ gap: theme.space[2] }}>
          <Text variant="overline" color="textMuted" accessibilityRole="header">
            {t('homework.sheet.yourWork', copy)}
          </Text>
          {sub.files.map((f, i) => (
            <Pressable
              key={f.fileId}
              testID={`homeworkSheet.file.${f.fileId}`}
              accessible
              disabled={!onOpenFile}
              onPress={() => onOpenFile?.(sub.files, i)}
              accessibilityRole={onOpenFile ? 'button' : undefined}
              accessibilityLabel={f.name}
              accessibilityHint={onOpenFile ? t('materials.openHint') : undefined}
              style={[
                styles.row,
                { gap: theme.space[3], padding: theme.space[3], borderRadius: theme.radius.input, backgroundColor: theme.colors.bg },
              ]}
            >
              <Icon name={f.contentType.startsWith('image/') ? 'image' : 'file-text'} color="textMuted" />
              <Text variant="bodySmall" style={styles.grow} numberOfLines={2}>
                {d.status === 'submitted' ? t('homework.sheet.waiting', { name: f.name }) : f.name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {canHandIn ? (
        <View style={{ gap: theme.space[3] }}>
          <AttachmentDropzone
            files={files}
            onPick={onPick}
            maxFiles={MAX_HANDIN_FILES}
            onRemove={i => setFiles(prev => prev.filter((_, j) => j !== i))}
            uploading={handIn.progress.phase === 'uploading' ? handIn.progress : undefined}
            error={error}
            prompt={t('attachments.workPrompt')}
            disabled={busy}
            testID="homeworkSheet.dropzone"
          />
          {missing ? (
            <Text variant="caption" color="dangerOn" testID="homeworkSheet.overdue">
              {t('homework.sheet.overdueWarning')}
            </Text>
          ) : null}
          <Text variant="caption" color="textMuted">
            {t('homework.sheet.oneHandIn')}
          </Text>
          <Button
            label={missing ? t('homework.sheet.submitLate') : t('homework.sheet.submit')}
            icon="send-horizontal"
            loading={busy}
            onPress={submit}
            testID="homeworkSheet.submit"
          />
          <Button label={t('common.cancel')} variant="secondary" disabled={busy} onPress={onDone} testID="homeworkSheet.cancel" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  end: { alignItems: 'flex-end' },
});
