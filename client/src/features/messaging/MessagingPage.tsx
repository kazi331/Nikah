import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageCircle,
  Send,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppState } from '../../services/AppStateContext';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { LanguageSwitcher } from '../../components/shared/LanguageSwitcher';

export const MessagingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, localize, formatNum } = useLanguage();
  const {
    conversations,
    getProfileById,
    sendMessage,
    markConversationRead,
    blockedIds,
  } = useAppState();

  const visibleConversations = useMemo(
    () => conversations.filter((c) => !blockedIds.includes(c.profileId)),
    [conversations, blockedIds]
  );

  const initialChatParam = searchParams.get('chat');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialChatParam || (visibleConversations[0]?.id ?? null)
  );
  // On mobile, track whether thread view is open
  const [mobileThreadOpen, setMobileThreadOpen] = useState<boolean>(Boolean(initialChatParam));
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeConversation = useMemo(
    () => visibleConversations.find((c) => c.id === selectedId) || null,
    [visibleConversations, selectedId]
  );

  const activeProfile = activeConversation
    ? getProfileById(activeConversation.profileId)
    : undefined;

  useEffect(() => {
    if (activeConversation && activeConversation.unreadCount > 0) {
      markConversationRead(activeConversation.id);
    }
  }, [activeConversation, markConversationRead]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length]);

  const handleSelectConversation = (convId: string) => {
    setSelectedId(convId);
    setMobileThreadOpen(true);
    setSearchParams({ chat: convId }, { replace: true });
    markConversationRead(convId);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    sendMessage(activeConversation.id, draft);
    setDraft('');
  };

  if (visibleConversations.length === 0) {
    return (
      <div className="space-y-6 py-5 lg:py-8">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-editorial text-2xl font-semibold text-[#38252F] sm:text-3xl">
              {t.messaging.title}
            </h1>
            <p className="mt-1 text-sm text-[#81767A]">{t.messaging.subtitle}</p>
          </div>
          <div className="lg:hidden">
            <LanguageSwitcher />
          </div>
        </header>

        <EmptyState
          icon={<MessageCircle className="h-6 w-6" />}
          title={t.messaging.emptyTitle}
          description={t.messaging.emptySub}
          action={
            <Button variant="primary" size="sm" onClick={() => navigate('/interests')}>
              {t.nav.interests}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="py-5 lg:py-8">
      <header
        className={`mb-5 flex items-start justify-between gap-3 ${
          mobileThreadOpen ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div>
          <h1 className="font-editorial text-2xl font-semibold text-[#38252F] sm:text-3xl">
            {t.messaging.title}
          </h1>
          <p className="mt-1 text-sm text-[#81767A]">{t.messaging.subtitle}</p>
        </div>
        <div className="lg:hidden">
          <LanguageSwitcher />
        </div>
      </header>

      <div className="grid min-h-[560px] grid-cols-1 overflow-hidden rounded-3xl border border-[#E8E0D6] bg-white md:grid-cols-12">
        {/* Conversation List */}
        <div
          className={`border-r border-[#EFE9DF] md:col-span-5 lg:col-span-4 ${
            mobileThreadOpen ? 'hidden md:block' : 'block'
          }`}
        >
          <div className="border-b border-[#EFE9DF] px-4 py-3 text-xs font-medium text-[#81767A]">
            {t.messaging.demoBadge}
          </div>
          <div className="divide-y divide-[#F3EDE5]">
            {visibleConversations.map((conv) => {
              const profile = getProfileById(conv.profileId);
              if (!profile) return null;
              const lastMessage = conv.messages[conv.messages.length - 1];
              const isSelected = conv.id === activeConversation?.id;

              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => handleSelectConversation(conv.id)}
                  className={`flex min-h-[78px] w-full items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                    isSelected ? 'bg-[#F6ECEF]/75' : 'hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Avatar
                    src={profile.photos[0]}
                    alt={localize(profile.name)}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-[#30242A]">
                        {localize(profile.name)}
                      </p>
                      <span className="tabular-nums shrink-0 text-[11px] text-[#81767A]">
                        {conv.lastUpdated}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-[#6E6166]">
                        {lastMessage?.text}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="tabular-nums flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#762F43] px-1.5 text-[10px] font-bold text-white">
                          {formatNum(conv.unreadCount)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Conversation Thread */}
        <div
          className={`flex flex-col md:col-span-7 lg:col-span-8 ${
            mobileThreadOpen ? 'flex' : 'hidden md:flex'
          }`}
        >
          {activeConversation && activeProfile ? (
            <>
              {/* Thread Header */}
              <div className="flex items-center justify-between gap-3 border-b border-[#EFE9DF] px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileThreadOpen(false)}
                    aria-label={t.common.back}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#38252F] hover:bg-[#F7F4EF] md:hidden"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <Avatar
                    src={activeProfile.photos[0]}
                    alt={localize(activeProfile.name)}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-[#30242A]">
                      {localize(activeProfile.name)}
                    </h2>
                    <p className="truncate text-xs text-[#81767A]">
                      {localize(activeProfile.currentLocation)}
                    </p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<User className="h-3.5 w-3.5" />}
                  onClick={() => navigate(`/biodata/${activeProfile.id}`)}
                >
                  {t.messaging.viewProfile}
                </Button>
              </div>

              {/* Respectful Family Notice */}
              <div className="flex items-center gap-2 border-b border-[#F3EDE5] bg-[#FAF7F2] px-4 py-2 text-[11px] text-[#6E6166]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#4A6D53]" />
                <span>{t.messaging.guardianVisibleNote}</span>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#FCFBF9] p-4 sm:p-5 max-h-[55dvh] md:max-h-[460px]">
                {activeConversation.messages.map((msg) => {
                  const isMe = msg.sender === 'me';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[75%] ${
                          isMe
                            ? 'rounded-br-sm bg-[#762F43] text-white'
                            : 'rounded-bl-sm border border-[#E8E0D6] bg-white text-[#30242A]'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="tabular-nums mt-1 px-1 text-[10px] text-[#81767A]">
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2.5 border-t border-[#EFE9DF] bg-white p-3.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t.messaging.inputPlaceholder}
                  className="min-h-[46px] flex-1 rounded-full border border-[#E2D8CE] bg-[#FAF8F5] px-4 text-sm text-[#30242A] placeholder:text-[#9A8E92] focus:border-[#762F43] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#762F43]/15"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label={t.messaging.send}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#762F43] text-white transition-colors hover:bg-[#612436] disabled:opacity-45"
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageCircle className="h-8 w-8 text-[#D7B98E]" />
              <p className="mt-3 font-editorial text-lg font-semibold text-[#38252F]">
                {t.messaging.selectConversation}
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#81767A]">
                {t.messaging.selectConversationSub}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
