import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { type ChildProfile, listChildren } from './children-api';
import { ChildrenScreen } from './ChildrenScreen';
import { ChildSelect } from './ChildSelect';
import { TabList } from './shared/TabList';

const DashboardScreen = lazy(() =>
  import('./dashboard/DashboardScreen').then((module) => ({ default: module.DashboardScreen })),
);
const SettingsScreen = lazy(() =>
  import('./settings/SettingsScreen').then((module) => ({ default: module.SettingsScreen })),
);

type ParentTab = 'children' | 'progress' | 'settings';

const PARENT_TABS: ParentTab[] = ['children', 'progress', 'settings'];

type ParentTabsProps = {
  onPlay: (childId: string) => void;
  onAccountDeleted: () => void;
};

export function ParentTabs({ onPlay, onAccountDeleted }: ParentTabsProps) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<ParentTab>('children');
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string>();

  useEffect(() => {
    let active = true;
    void listChildren().then((reply) => {
      if (!active) return;
      const loaded = reply.ok ? reply.data : [];
      setChildren(loaded);
      setSelectedId((current) =>
        loaded.some((child) => child.id === current) ? current : loaded[0]?.id,
      );
    });
    return () => {
      active = false;
    };
  }, [tab]);

  const selected = children.find((child) => child.id === selectedId) ?? children[0];

  return (
    <div className="flex flex-col gap-6 text-lg">
      <TabList
        tabs={PARENT_TABS.map((id) => ({ id, label: t(`parentTabs.${id}`) }))}
        selected={tab}
        onSelect={setTab}
      />

      <div role="tabpanel" className="flex flex-col gap-5">
        {tab === 'children' ? <ChildrenScreen onPlay={onPlay} /> : null}

        {tab === 'progress' ? (
          children.length === 0 ? (
            <p>{t('parentTabs.noChildren')}</p>
          ) : (
            <>
              <ChildSelect children={children} value={selected?.id} onChange={setSelectedId} />
              <Suspense fallback={<p>{t('account.loading')}</p>}>
                {selected ? <DashboardScreen child={selected} /> : null}
              </Suspense>
            </>
          )
        ) : null}

        {tab === 'settings' ? (
          <Suspense fallback={<p>{t('account.loading')}</p>}>
            {children.length > 0 ? (
              <ChildSelect children={children} value={selected?.id} onChange={setSelectedId} />
            ) : null}
            <SettingsScreen child={selected} onAccountDeleted={onAccountDeleted} />
          </Suspense>
        ) : null}
      </div>
    </div>
  );
}
