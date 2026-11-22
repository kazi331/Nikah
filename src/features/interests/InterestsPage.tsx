import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Heart,
  MapPin,
  MessageCircle,
  X,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import type { InterestStatus } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import { VerificationBadge } from '../../components/ui/VerificationBadge';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';
import { useToast } from '../../components/ui/Toast';

type TabKey = InterestStatus | 'shortlisted';

export const InterestsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, localize, formatNum } = useLanguage();
  const {
    interests,
    shortlistedIds,
    getProfileById,
    respondToInterest,
    sendInterest,
    toggleShortlist,
    ensureConversationForProfile,
    blockedIds,
  } = useAppState();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TabKey>('received');
  const [pendingAction, setPendingAction] = useState<{
    interestId: string;
    action: 'accepted' | 'declined';
  } | null>(null);

  const counts = useMemo(() => {
    const validInterests = interests.filter((i) => !blockedIds.includes(i.profileId));
    return {
      received: validInterests.filter((i) => i.status === 'received').length,
      sent: validInterests.filter((i) => i.status === 'sent').length,
      accepted: validInterests.filter((i) => i.status === 'accepted').length,
      declined: validInterests.filter((i) => i.status === 'declined').length,
      shortlisted: shortlistedIds.filter((id) => !blockedIds.includes(id)).length,
    };
  }, [interests, shortlistedIds, blockedIds]);

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'received', label: t.interests.tabs.received, count: counts.received },
    { key: 'sent', label: t.interests.tabs.sent, count: counts.sent },
    { key: 'accepted', label: t.interests.tabs.accepted, count: counts.accepted },
    { key: 'declined', label: t.interests.tabs.declined, count: counts.declined },
    { key: 'shortlisted', label: t.interests.tabs.shortlisted, count: counts.shortlisted },
  ];

  const activeItems = useMemo(() => {
    if (activeTab === 'shortlisted') return [];
    return interests.filter(
      (i) => i.status === activeTab && !blockedIds.includes(i.profileId)
    );
  }, [interests, activeTab, blockedIds]);

  const shortlistedProfiles = useMemo(
    () =>
      shortlistedIds
        .filter((id) => !blockedIds.includes(id))
        .map((id) => getProfileById(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [shortlistedIds, blockedIds, getProfileById]
  );

  const handleConfirmResponse = () => {
    if (!pendingAction) return;
    respondToInterest(pendingAction.interestId, pendingAction.action);
    showToast(
      pendingAction.action === 'accepted'
        ? t.interests.toastAccepted
        : t.interests.toastDeclined,
      pendingAction.action === 'accepted' ? 'success' : 'info'
    );
    setPendingAction(null);
  };

  const emptyCopy = {
    received: { title: t.interests.empty.received, sub: t.interests.empty.receivedSub },
    sent: { title: t.interests.empty.sent, sub: t.interests.empty.sentSub },
    accepted: { title: t.interests.empty.accepted, sub: t.interests.empty.acceptedSub },
    declined: { title: t.interests.empty.declined, sub: t.interests.empty.declinedSub },
    shortlisted: {
      title: t.interests.empty.shortlisted,
      sub: t.interests.empty.shortlistedSub,
    },
  }[activeTab];

  return (
    <div className="space-y-6 py-5 lg:py-8">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#38252F] sm:text-3xl">
            {t.interests.title}
          </h1>
          <p className="mt-1 text-sm text-[#81767A]">{t.interests.subtitle}</p>
        </div>
        <div className="lg:hidden">
          <LanguageSwitcher />
        </div>
      </header>

      {/* Interactive Segmented Tabs */}
      <div
        role="tablist"
        aria-label={t.interests.title}
        className="no-scrollbar flex gap-2 overflow-x-auto pb-1"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#762F43] bg-[#762F43] text-white'
                  : 'border-[#E6DDD3] bg-white text-[#594B51] hover:border-[#CBBFB2]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[11px] ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F7F4EF] text-[#81767A]'
                }`}
              >
                {formatNum(tab.count)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {activeTab === 'shortlisted' ? (
        shortlistedProfiles.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" />}
            title={emptyCopy.title}
            description={emptyCopy.sub}
            action={
              <Button variant="primary" size="sm" onClick={() => navigate('/discover')}>
                {t.nav.discover}
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {shortlistedProfiles.map((profile) => {
              const existingInterest = interests.find((i) => i.profileId === profile.id);
              return (
                <div
                  key={profile.id}
                  className="rounded-3xl border border-[#E8E0D6] bg-white p-5"
                >
                  <div className="flex items-start gap-3.5">
                    <Avatar
                      src={profile.photos[0]}
                      alt={localize(profile.name)}
                      size="lg"
                      blurred={profile.photoPrivacy === 'on_request'}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="truncate font-editorial text-lg font-semibold text-[#30242A]">
                          {localize(profile.name)},{' '}
                          <span className="tabular-nums font-sans">
                            {formatNum(profile.age)}
                          </span>
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            toggleShortlist(profile.id);
                            showToast(t.interests.toastRemovedShortlist, 'info');
                          }}
                          aria-label="Remove from shortlist"
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[#762F43] hover:bg-[#F6ECEF]"
                        >
                          <Bookmark className="h-4.5 w-4.5 fill-current" />
                        </button>
                      </div>
                      <p className="text-xs text-[#6E6166]">
                        {t.enums.education[profile.educationLevel]} ·{' '}
                        {localize(profile.professionTitle)}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#81767A]">
                        <MapPin className="h-3.5 w-3.5 text-[#762F43]" />
                        {localize(profile.currentLocation)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/biodata/${profile.id}`)}
                    >
                      {t.common.viewBiodata}
                    </Button>
                    {existingInterest ? (
                      <Button
                        variant="soft"
                        size="sm"
                        leftIcon={<Check className="h-3.5 w-3.5 text-[#4A6D53]" />}
                        disabled
                      >
                        {t.common.interestSent}
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Heart className="h-3.5 w-3.5" />}
                        onClick={() => {
                          sendInterest(profile.id);
                          showToast(t.interests.toastSent, 'success');
                        }}
                      >
                        {t.common.sendInterest}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : activeItems.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title={emptyCopy.title}
          description={emptyCopy.sub}
          action={
            activeTab === 'sent' ? (
              <Button variant="primary" size="sm" onClick={() => navigate('/discover')}>
                {t.nav.discover}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {activeItems.map((record) => {
            const profile = getProfileById(record.profileId);
            if (!profile) return null;
            return (
              <article
                key={record.id}
                className="rounded-3xl border border-[#E8E0D6] bg-white p-5"
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => navigate(`/biodata/${profile.id}`)}
                    className="shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#762F43]"
                  >
                    <Avatar
                      src={profile.photos[0]}
                      alt={localize(profile.name)}
                      size="lg"
                      blurred={
                        profile.photoPrivacy === 'on_request' && record.status !== 'accepted'
                      }
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/biodata/${profile.id}`)}
                        className="text-left hover:underline"
                      >
                        <h2 className="font-editorial text-lg font-semibold text-[#30242A]">
                          {localize(profile.name)},{' '}
                          <span className="tabular-nums font-sans">
                            {formatNum(profile.age)}
                          </span>
                        </h2>
                      </button>
                      <span className="text-xs text-[#81767A]">{record.timestamp}</span>
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6E6166]">
                      <span>{t.enums.education[profile.educationLevel]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{localize(profile.professionTitle)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{localize(profile.currentLocation)}</span>
                    </div>

                    <div className="mt-1.5">
                      <VerificationBadge verification={profile.verification} variant="inline" />
                    </div>
                  </div>
                </div>

                {record.note && (
                  <p className="mt-4 rounded-2xl bg-[#FAF7F2] px-4 py-3 text-sm leading-relaxed text-[#4E4147]">
                    “{localize(record.note)}”
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => navigate(`/biodata/${profile.id}`)}
                  >
                    {t.common.viewBiodata}
                  </Button>

                  {record.status === 'received' && (
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Check className="h-4 w-4" />}
                        onClick={() =>
                          setPendingAction({ interestId: record.id, action: 'accepted' })
                        }
                      >
                        {t.common.accept}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<X className="h-4 w-4" />}
                        onClick={() =>
                          setPendingAction({ interestId: record.id, action: 'declined' })
                        }
                      >
                        {t.common.decline}
                      </Button>
                    </>
                  )}

                  {record.status === 'accepted' && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<MessageCircle className="h-4 w-4" />}
                      onClick={() => {
                        const convId = ensureConversationForProfile(profile.id);
                        navigate(`/messages?chat=${convId}`);
                      }}
                    >
                      {t.interests.openChat}
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Accept / Decline Confirmation Modal */}
      <Modal
        open={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        title={
          pendingAction?.action === 'accepted'
            ? t.interests.confirmAcceptTitle
            : t.interests.confirmDeclineTitle
        }
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setPendingAction(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant={pendingAction?.action === 'accepted' ? 'primary' : 'danger'}
              size="sm"
              onClick={handleConfirmResponse}
            >
              {pendingAction?.action === 'accepted' ? t.common.accept : t.common.decline}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-[#5C4E54]">
          {pendingAction?.action === 'accepted'
            ? t.interests.confirmAcceptDesc
            : t.interests.confirmDeclineDesc}
        </p>
      </Modal>
    </div>
  );
};
