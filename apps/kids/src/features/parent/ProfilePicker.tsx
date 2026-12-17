import { Button, ChoiceTile, ScreenFrame, TopBar } from '@dreamylearn/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { getActiveChildId } from '../progress/active-child';
import { LOCAL_CHILD_ID } from '../progress/progress-types';
import { AVATAR_EMOJI, type AvatarId, type PictureId } from './avatars';
import { type ChildProfile, listChildren, verifyChildPin } from './children-api';
import { chooseChild } from './choose-child';
import { PicturePin } from './PicturePin';
import { restore, useSession } from './session';

export function ProfilePicker() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = useSession();
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [activeChildId, setActiveChildId] = useState<string>();
  const [pinChild, setPinChild] = useState<ChildProfile>();
  const [pinError, setPinError] = useState<string>();
  const [pinAttempt, setPinAttempt] = useState(0);

  useEffect(() => {
    if (session.status === 'unknown') void restore();
  }, [session.status]);

  useEffect(() => {
    if (session.status !== 'signedIn') return;
    void listChildren().then((result) => {
      if (result.ok) setChildren(result.data);
    });
  }, [session.status]);

  useEffect(() => {
    void getActiveChildId().then(setActiveChildId);
  }, []);

  async function choose(childId: string) {
    await chooseChild(childId);
    navigate('/map');
  }

  function pick(child: ChildProfile) {
    if (child.hasPin && child.id !== activeChildId) {
      setPinError(undefined);
      setPinChild(child);
      return;
    }
    void choose(child.id);
  }

  async function verify(pictures: PictureId[]) {
    if (!pinChild) return;
    const result = await verifyChildPin(pinChild.id, pictures);
    if (result.ok) {
      await choose(pinChild.id);
      return;
    }
    if (result.status === 401) setPinError(t('pin.wrong'));
    else if (result.status === 0) setPinError(t('pin.offline'));
    else setPinError(t(result.errorKey));
    setPinAttempt((attempt) => attempt + 1);
  }

  return (
    <ScreenFrame
      topBar={
        <TopBar title={t('picker.title')} backLabel={t('nav.back')} onBack={() => navigate('/')} />
      }
    >
      {pinChild ? (
        <div className="flex flex-col gap-4">
          <PicturePin
            key={pinAttempt}
            title={t('pin.enterTitle')}
            onConfirm={(pictures) => void verify(pictures)}
            errorMessage={pinError}
          />
          <Button variant="ghost" onClick={() => setPinChild(undefined)}>
            {t('children.cancel')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <ChoiceTile
            label={t('picker.localChild')}
            icon={<span className="text-5xl">🙂</span>}
            state={activeChildId === LOCAL_CHILD_ID || !activeChildId ? 'selected' : 'idle'}
            onSelect={() => void choose(LOCAL_CHILD_ID)}
          />
          {children.map((child) => (
            <ChoiceTile
              key={child.id}
              label={child.nickname}
              icon={
                <span className="text-5xl">{AVATAR_EMOJI[child.avatarId as AvatarId] ?? '🙂'}</span>
              }
              state={child.id === activeChildId ? 'selected' : 'idle'}
              onSelect={() => pick(child)}
            />
          ))}
        </div>
      )}
    </ScreenFrame>
  );
}
