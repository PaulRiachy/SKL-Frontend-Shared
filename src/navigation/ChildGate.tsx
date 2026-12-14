// Parent app (C24, ADR-032): a section about a child waits here until there is an active one, so no shared
// screen has to know about "no child yet". GET /me/children loading or failed, or nobody linked.
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ChildSummary } from '../api/types/config';
import { Screen } from '../components/layout/Screen';
import { useCmsConfig } from '../features/config/api';
import { useActiveChild } from '../hooks/useActiveChild';
import { useRole } from '../hooks/useRole';
import { useLanguage } from '../i18n/I18nProvider';
import { labelForKey } from './drawerModel';

export function ChildGate({ screenKey, children }: { screenKey: string; children: React.ReactNode }) {
  // `child`, not only the stored id: the screens name the child, and the list confirms it is still linked.
  const { child, query } = useActiveChild();
  return child ? <>{children}</> : <NoChildYet screenKey={screenKey} query={query} />;
}

function NoChildYet({ screenKey, query }: { screenKey: string; query: ReturnType<typeof useActiveChild>['query'] }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const cms = useCmsConfig(useRole(), language);
  return (
    <Screen
      testID={screenKey}
      header={{ title: labelForKey(cms.data, screenKey) ?? '' }}
      query={query}
      isEmpty={(list: ChildSummary[]) => list.length === 0}
      empty={{
        icon: 'users',
        title: t('home.parent.noChildrenTitle'),
        message: t('home.parent.noChildrenBody'),
        testID: `${screenKey}.noChildren`,
      }}
      skeleton={{ variant: 'card', count: 3 }}
    >
      {null}
    </Screen>
  );
}
