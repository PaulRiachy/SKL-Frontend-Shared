// #11 New announcement (spec-screens #11, prototype T `announce` @1849; C36, ADR-044). Teachers only.
// Top to bottom: the audience (the classes the teacher teaches, plus Students and Parents), a title, the
// message, up to 5 PDF/JPG/PNG files (uploaded first, purpose=announcement) and "Schedule for later" (a day
// and a time in Beirut, in the future). The prototype's chips, Attach and Schedule are visual only; the
// recipient count is the server's (`recipientCount`, shown in the toast). Server field errors (422) land on
// their field; a class that is not the teacher's gives 403.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { validateUpload, type LocalFile } from '../../../api/files';
import { ANNOUNCEMENT_BODY_MAX, ANNOUNCEMENT_MAX_FILES, ANNOUNCEMENT_TITLE_MAX } from '../../../api/types/announcements';
import { AttachmentDropzone, type AttachmentSource } from '../../../components/inputs/AttachmentDropzone';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { SelectField } from '../../../components/inputs/SelectField';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Checkbox } from '../../../components/primitives/Checkbox';
import { Text } from '../../../components/primitives/Text';
import { TextArea } from '../../../components/primitives/TextArea';
import { TextField } from '../../../components/primitives/TextField';
import { Toggle } from '../../../components/primitives/Toggle';
import { useNow } from '../../../hooks/useNow';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { PickerError, pickAttachment } from '../../../services/attachmentPicker';
import { useTheme } from '../../../theme';
import { addSchoolDays, beirutDay, beirutInstant, formatDay, weekdayIndex } from '../../../utils/dates';
import { haptics } from '../../../utils/haptics';
import { useTeacherClasses } from '../../teacherClasses/api';
import { useCreateAnnouncement } from '../api';

const DAY_CHOICES = 10;
const TIMES = ['07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

type Field = 'title' | 'body' | 'classes' | 'who' | 'when' | 'file';
type Errors = Partial<Record<Field, string>>;

export interface NewAnnouncementSheetProps {
  visible: boolean;
  /** Pre-ticked class (from a class's "Announce" action). */
  defaultClassId?: string;
  onClose: () => void;
}

/** Today (if a school day) and the next school days: the days a post can go out. */
export function scheduleDays(today: string, count: number): string[] {
  const out: string[] = [];
  let day = today;
  while (out.length < count) {
    if (weekdayIndex(day) < 5) {
      out.push(day);
    }
    day = addSchoolDays(day, 1);
  }
  return out;
}

export function NewAnnouncementSheet({ visible, defaultClassId, onClose }: NewAnnouncementSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const now = useNow();
  const classes = useTeacherClasses('all');
  const create = useCreateAnnouncement();
  const days = useMemo(() => scheduleDays(beirutDay(now), DAY_CHOICES), [now]);

  const [classIds, setClassIds] = useState<string[]>([]);
  const [students, setStudents] = useState(true);
  const [parents, setParents] = useState(true);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [fileError, setFileError] = useState<string | undefined>();
  const [later, setLater] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState('08:00');
  const [errors, setErrors] = useState<Errors>({});

  // Fresh values each time the sheet opens, not on a refetch while it is open (that would wipe the typing).
  const wasVisible = useRef(false);
  useEffect(() => {
    const opened = visible && !wasVisible.current;
    wasVisible.current = visible;
    if (opened) {
      setClassIds(defaultClassId ? [defaultClassId] : []);
      setStudents(true);
      setParents(true);
      setTitle('');
      setBody('');
      setFiles([]);
      setFileError(undefined);
      setLater(false);
      setDay(days[1] ?? days[0] ?? null);
      setTime('08:00');
      setErrors({});
    }
  }, [visible, defaultClassId, days]);

  // A class appears once even when the teacher teaches two subjects in it.
  const classRows = useMemo(() => {
    const seen = new Set<string>();
    return (classes.data?.classes ?? []).filter(c => !seen.has(c.classId) && !!seen.add(c.classId));
  }, [classes.data]);

  const dayLabel = (d: string) => {
    const s = formatDay(d, language, 'medium');
    return language === 'ar' ? isoLTR(s) : s;
  };

  const toggleClass = (id: string, on: boolean) => {
    setClassIds(prev => (on ? [...prev, id] : prev.filter(x => x !== id)));
    setErrors(e => ({ ...e, classes: undefined }));
  };

  const onPick = async (source: AttachmentSource) => {
    setFileError(undefined);
    try {
      const picked = await pickAttachment(source, ['image', 'pdf'], ANNOUNCEMENT_MAX_FILES - files.length);
      const next = [...files];
      for (const f of picked) {
        const invalid = validateUpload(f, 'announcement');
        if (invalid) {
          setFileError(t(errorMessageKey(invalid)));
          return;
        }
        next.push(f);
      }
      setFiles(next.slice(0, ANNOUNCEMENT_MAX_FILES));
    } catch (e) {
      setFileError(t(e instanceof PickerError && e.reason === 'cameraUnavailable' ? 'attachments.cameraDenied' : 'attachments.pickFailed'));
    }
  };

  const submit = () => {
    const next: Errors = {};
    if (!title.trim()) {
      next.title = t('announce.needTitle');
    }
    if (!body.trim()) {
      next.body = t('announce.needBody');
    }
    if (!classIds.length) {
      next.classes = t('announce.needClass');
    }
    if (!students && !parents) {
      next.who = t('announce.needWho');
    }
    const scheduledAt = later && day ? beirutInstant(day, time) : undefined;
    if (scheduledAt && scheduledAt.getTime() <= now.getTime()) {
      next.when = t('announce.needFuture');
    }
    setErrors(next);
    if (Object.keys(next).length) {
      haptics.error();
      return;
    }
    create.mutate(
      {
        title: title.trim(),
        body: body.trim(),
        audience: { classIds, includeStudents: students, includeParents: parents },
        files,
        ...(scheduledAt ? { scheduledAt: scheduledAt.toISOString() } : {}),
      },
      {
        onSuccess: res => {
          haptics.light();
          toast.show({ tone: 'success', message: t(res.status === 'scheduled' ? 'announce.scheduledToast' : 'announce.published', { count: res.recipientCount }) });
          onClose();
        },
        onError: e => {
          haptics.error();
          const fields = isAppError(e) && e.status === 422 ? e.errors : undefined;
          if (fields && (fields.title || fields.body || fields.audience || fields.scheduledAt || fields.attachmentFileIds)) {
            setErrors({
              title: fields.title ? t('announce.needTitle') : undefined,
              body: fields.body ? t('announce.needBody') : undefined,
              classes: fields.audience ? t('announce.needClass') : undefined,
              when: fields.scheduledAt ? t('announce.needFuture') : undefined,
              file: fields.attachmentFileIds ? t('attachments.pickFailed') : undefined,
            });
          } else {
            toast.show({ tone: 'error', message: t(errorMessageKey(e)) });
          }
        },
      },
    );
  };

  const busy = create.isPending;
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('announce.title')}
      variant="full"
      footer={
        <Button
          label={busy ? t('announce.uploading') : t(later ? 'announce.publishScheduled' : 'announce.publish')}
          icon="send-horizontal"
          onPress={submit}
          loading={busy}
          disabled={busy}
          testID="announce.submit"
        />
      }
      testID="announceSheet"
    >
      <View style={{ gap: theme.space[4] }}>
        <View style={{ gap: theme.space[2] }}>
          <Text variant="bodySmall" weight={700}>
            {t('announce.audience')}
          </Text>
          {classes.isError ? (
            <ErrorState compact error={classes.error} onRetry={() => classes.refetch()} retrying={classes.isFetching} testID="announce.error" />
          ) : classes.isPending ? (
            <Skeleton variant="list" count={2} testID="announce.classesLoading" />
          ) : classRows.length === 0 ? (
            <Text variant="caption" color="textMuted" testID="announce.noClasses">
              {t('announce.noClasses')}
            </Text>
          ) : (
            classRows.map(c => (
              <Checkbox
                key={c.classId}
                label={`${c.subjectName} ${language === 'ar' ? isoLTR(c.group) : c.group}`}
                checked={classIds.includes(c.classId)}
                onChange={on => toggleClass(c.classId, on)}
                disabled={busy}
                testID={`announce.class.${c.classId}`}
              />
            ))
          )}
          {errors.classes ? (
            <Text variant="caption" color="danger" testID="announce.classesError">
              {errors.classes}
            </Text>
          ) : null}
          <Checkbox label={t('announce.students')} checked={students} onChange={setStudents} disabled={busy} testID="announce.students" />
          <Checkbox label={t('announce.parents')} checked={parents} onChange={setParents} disabled={busy} testID="announce.parents" />
          {errors.who ? (
            <Text variant="caption" color="danger" testID="announce.whoError">
              {errors.who}
            </Text>
          ) : null}
        </View>
        <TextField
          label={t('announce.titleLabel')}
          value={title}
          onChange={v => {
            setTitle(v);
            setErrors(e => ({ ...e, title: undefined }));
          }}
          placeholder={t('announce.titlePlaceholder')}
          maxLength={ANNOUNCEMENT_TITLE_MAX}
          error={errors.title}
          requirement="required"
          disabled={busy}
          testID="announce.title"
        />
        <TextArea
          label={t('announce.bodyLabel')}
          value={body}
          onChange={v => {
            setBody(v);
            setErrors(e => ({ ...e, body: undefined }));
          }}
          placeholder={t('announce.bodyPlaceholder')}
          maxLength={ANNOUNCEMENT_BODY_MAX}
          error={errors.body}
          requirement="required"
          disabled={busy}
          testID="announce.body"
        />
        <AttachmentDropzone
          accept={['image', 'pdf']}
          maxFiles={ANNOUNCEMENT_MAX_FILES}
          files={files}
          onPick={onPick}
          onRemove={i => setFiles(prev => prev.filter((_, j) => j !== i))}
          uploading={busy && files.length ? { uploaded: 0, total: files.length } : undefined}
          error={fileError ?? errors.file}
          prompt={t('announce.attachPrompt')}
          disabled={busy}
          testID="announce.dropzone"
        />
        <View style={[styles.row, styles.center, { gap: theme.space[3] }]}>
          <View style={styles.fill}>
            <Text variant="body" weight={700}>
              {t('announce.schedule')}
            </Text>
            <Text variant="caption" color="textMuted">
              {t('announce.scheduleHint')}
            </Text>
          </View>
          <Toggle value={later} onChange={setLater} accessibilityLabel={t('announce.schedule')} disabled={busy} testID="announce.schedule" />
        </View>
        {later ? (
          <View style={[styles.row, { gap: theme.space[3] }]}>
            <View style={styles.day}>
              <SelectField
                label={t('announce.day')}
                options={days.map(d => ({ key: d, label: dayLabel(d) }))}
                value={day}
                onChange={setDay}
                error={errors.when}
                testID="announce.day"
              />
            </View>
            <View style={styles.time}>
              <SelectField label={t('announce.time')} options={TIMES.map(x => ({ key: x, label: x }))} value={time} onChange={setTime} testID="announce.time" />
            </View>
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  center: { alignItems: 'center' },
  fill: { flex: 1 },
  day: { flex: 3 },
  time: { flex: 2 },
});
