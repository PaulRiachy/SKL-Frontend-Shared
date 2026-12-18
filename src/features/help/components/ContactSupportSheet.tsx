// #38 Contact support (teachers; spec #112, no prototype: the prototype's Help & support is a toast). Topic (Account |
// Technical | Other, from `supportCategories` of #111), Subject and "What happened?". 429 RATE_LIMITED shows its message.
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { SUPPORT_SUBJECT_MAX, SUPPORT_TEXT_MAX, type SupportCategory } from '../../../api/types/help';
import { SelectField } from '../../../components/inputs/SelectField';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { TextArea } from '../../../components/primitives/TextArea';
import { TextField } from '../../../components/primitives/TextField';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { useContactSupport } from '../api';

export interface ContactSupportSheetProps {
  visible: boolean;
  categories: SupportCategory[];
  onClose: () => void;
}

type Errors = { subject?: string; text?: string };

export function ContactSupportSheet({ visible, categories, onClose }: ContactSupportSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const send = useContactSupport();
  const [category, setCategory] = useState<SupportCategory>(categories[0] ?? 'technical');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  const wasVisible = useRef(false);
  useEffect(() => {
    const opened = visible && !wasVisible.current;
    wasVisible.current = visible;
    if (opened) {
      setCategory(categories[0] ?? 'technical');
      setSubject('');
      setText('');
      setErrors({});
    }
  }, [visible, categories]);

  const submit = () => {
    const next: Errors = {
      subject: subject.trim() ? undefined : t('helpSupport.needSubject'),
      text: text.trim() ? undefined : t('helpSupport.needText'),
    };
    setErrors(next);
    if (next.subject || next.text) {
      haptics.error();
      return;
    }
    send.mutate(
      { category, subject: subject.trim(), text: text.trim() },
      {
        onSuccess: () => {
          haptics.light();
          toast.show({ tone: 'success', message: t('helpSupport.sent') });
          onClose();
        },
        onError: e => {
          haptics.error();
          const fields = isAppError(e) && e.status === 422 ? e.errors : undefined;
          if (fields && (fields.subject || fields.text)) {
            setErrors({
              subject: fields.subject ? t('helpSupport.needSubject') : undefined,
              text: fields.text ? t('helpSupport.needText') : undefined,
            });
          } else {
            toast.show({ tone: 'error', message: t(errorMessageKey(e)) });
          }
        },
      },
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('helpSupport.title')}
      variant="full"
      footer={
        <Button
          label={t('helpSupport.submit')}
          icon="send-horizontal"
          onPress={submit}
          loading={send.isPending}
          disabled={send.isPending}
          testID="contactSupport.submit"
        />
      }
      testID="contactSupport"
    >
      <View style={{ gap: theme.space[4] }}>
        <SelectField
          label={t('helpSupport.categoryLabel')}
          options={categories.map(c => ({ key: c, label: t(`helpSupport.category.${c}`) }))}
          value={category}
          onChange={setCategory}
          testID="contactSupport.category"
        />
        <TextField
          label={t('helpSupport.subjectLabel')}
          value={subject}
          onChange={setSubject}
          placeholder={t('helpSupport.subjectPlaceholder')}
          maxLength={SUPPORT_SUBJECT_MAX}
          error={errors.subject}
          requirement="required"
          testID="contactSupport.subject"
        />
        <TextArea
          label={t('helpSupport.textLabel')}
          value={text}
          onChange={setText}
          maxLength={SUPPORT_TEXT_MAX}
          placeholder={t('helpSupport.textPlaceholder')}
          error={errors.text}
          requirement="required"
          testID="contactSupport.text"
        />
      </View>
    </BottomSheet>
  );
}
