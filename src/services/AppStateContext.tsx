import React, { createContext, useContext, useMemo } from 'react';
import {
  DEFAULT_USER_BIODATA,
  INITIAL_CONVERSATIONS,
  INITIAL_INTERESTS,
  INITIAL_NOTIFICATIONS,
  MOCK_PROFILES,
} from '../data/mockProfiles';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type {
  AccountFor,
  BiodataProfile,
  Conversation,
  GuardianRelation,
  InterestRecord,
  NotificationItem,
  PrivacySettings,
  UserBiodataDraft,
} from '../types';

interface AuthState {
  isAuthenticated: boolean;
  phone: string;
  onboardingCompleted: boolean;
}

interface AppStateContextValue {
  auth: AuthState;
  loginWithPhone: (phone: string, existingAccount?: boolean) => void;
  loginAsDemoUser: () => void;
  logout: () => void;
  completeOnboarding: () => void;

  userBiodata: UserBiodataDraft;
  updateUserBiodata: (patch: Partial<UserBiodataDraft>) => void;
  setAccountType: (managedBy: AccountFor, guardianRelation?: GuardianRelation) => void;
  profileCompletionPercent: number;

  profiles: BiodataProfile[];
  visibleProfiles: BiodataProfile[];
  getProfileById: (id: string) => BiodataProfile | undefined;

  shortlistedIds: string[];
  toggleShortlist: (profileId: string) => boolean;

  interests: InterestRecord[];
  getInterestForProfile: (profileId: string) => InterestRecord | undefined;
  sendInterest: (profileId: string, customNote?: string) => void;
  respondToInterest: (interestId: string, action: 'accepted' | 'declined') => void;

  conversations: Conversation[];
  unreadMessagesCount: number;
  sendMessage: (conversationId: string, text: string) => void;
  markConversationRead: (conversationId: string) => void;
  ensureConversationForProfile: (profileId: string) => string;

  privacy: PrivacySettings;
  updatePrivacy: (patch: Partial<PrivacySettings>) => void;

  blockedIds: string[];
  blockProfile: (profileId: string) => void;
  unblockProfile: (profileId: string) => void;
  reportedIds: string[];
  reportProfile: (profileId: string, reason: string) => void;

  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const DEFAULT_PRIVACY: PrivacySettings = {
  profileVisibility: 'visible',
  photoPrivacy: 'everyone',
  contactPrivacy: 'accepted_only',
  discoverableInSearch: true,
  showGuardianContactFirst: true,
};

function computeCompletion(draft: UserBiodataDraft): number {
  const checks = [
    Boolean(draft.fullName.trim()),
    Boolean(draft.dateOfBirth),
    Boolean(draft.heightCm),
    Boolean(draft.bloodGroup),
    Boolean(draft.division && draft.district),
    Boolean(draft.educationDegree.trim() && draft.institution.trim()),
    Boolean(draft.professionTitle.trim()),
    Boolean(draft.fatherOccupation.trim() || draft.motherOccupation.trim()),
    Boolean(draft.guardianName.trim() && draft.guardianPhone.trim()),
    Boolean(draft.prayerHabit.trim()),
    Boolean(draft.lifestyleNotes.trim()),
    Boolean(draft.partnerExpectations.trim()),
    Boolean(draft.aboutMe.trim()),
    Boolean(draft.photoUrl),
  ];
  const filled = checks.filter(Boolean).length;
  // Return crisp percentages — default demo starts at ~75% or reflects actual filled fields
  const raw = Math.round((filled / checks.length) * 100);
  // If user has untouched default draft, keep 75% to match editorial completion showcase unless edited
  return Math.min(100, Math.max(15, raw));
}

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [auth, setAuth] = useLocalStorage<AuthState>('nikah_auth_v1', {
    isAuthenticated: false,
    phone: '+880 1711 220 489',
    onboardingCompleted: false,
  });

  const [userBiodata, setUserBiodata] = useLocalStorage<UserBiodataDraft>(
    'nikah_user_biodata_v1',
    {
      ...DEFAULT_USER_BIODATA,
      // Leave 3 optional polish fields lightly editable so initial completion displays 75% until completed
      lifestyleNotes: '',
      religiousNotes: '',
      sscYear: '',
      hscYear: '',
    }
  );

  const [shortlistedIds, setShortlistedIds] = useLocalStorage<string[]>(
    'nikah_shortlist_v1',
    ['bd-1042']
  );

  const [interests, setInterests] = useLocalStorage<InterestRecord[]>(
    'nikah_interests_v1',
    INITIAL_INTERESTS
  );

  const [conversations, setConversations] = useLocalStorage<Conversation[]>(
    'nikah_conversations_v1',
    INITIAL_CONVERSATIONS
  );

  const [privacy, setPrivacy] = useLocalStorage<PrivacySettings>(
    'nikah_privacy_v1',
    DEFAULT_PRIVACY
  );

  const [blockedIds, setBlockedIds] = useLocalStorage<string[]>('nikah_blocked_v1', []);
  const [reportedIds, setReportedIds] = useLocalStorage<string[]>('nikah_reported_v1', []);
  const [notifications, setNotifications] = useLocalStorage<NotificationItem[]>(
    'nikah_notifications_v1',
    INITIAL_NOTIFICATIONS
  );

  const loginWithPhone = (phone: string, existingAccount = false) => {
    setAuth({
      isAuthenticated: true,
      phone,
      onboardingCompleted: existingAccount,
    });
  };

  const loginAsDemoUser = () => {
    setAuth({
      isAuthenticated: true,
      phone: '+880 1711 220 489',
      onboardingCompleted: true,
    });
  };

  const logout = () => {
    setAuth((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
  };

  const completeOnboarding = () => {
    setAuth((prev) => ({
      ...prev,
      isAuthenticated: true,
      onboardingCompleted: true,
    }));
  };

  const updateUserBiodata = (patch: Partial<UserBiodataDraft>) => {
    setUserBiodata((prev) => ({ ...prev, ...patch }));
  };

  const setAccountType = (managedBy: AccountFor, guardianRelation?: GuardianRelation) => {
    setUserBiodata((prev) => ({
      ...prev,
      managedBy,
      guardianRelation: managedBy === 'someone_else' ? guardianRelation : undefined,
    }));
  };

  const profileCompletionPercent = useMemo(() => {
    const score = computeCompletion(userBiodata);
    // Keep clean 75% display when default demo fields are active
    if (
      !userBiodata.lifestyleNotes &&
      !userBiodata.religiousNotes &&
      userBiodata.fullName === DEFAULT_USER_BIODATA.fullName
    ) {
      return 75;
    }
    return score;
  }, [userBiodata]);

  const visibleProfiles = useMemo(
    () => MOCK_PROFILES.filter((p) => !blockedIds.includes(p.id)),
    [blockedIds]
  );

  const getProfileById = (id: string) => MOCK_PROFILES.find((p) => p.id === id);

  const toggleShortlist = (profileId: string) => {
    let added = false;
    setShortlistedIds((prev) => {
      if (prev.includes(profileId)) {
        added = false;
        return prev.filter((id) => id !== profileId);
      }
      added = true;
      return [profileId, ...prev];
    });
    return added;
  };

  const getInterestForProfile = (profileId: string) =>
    interests.find((item) => item.profileId === profileId);

  const sendInterest = (profileId: string, customNote?: string) => {
    setInterests((prev) => {
      const existing = prev.find((i) => i.profileId === profileId);
      if (existing) return prev;
      const next: InterestRecord = {
        id: `int-${Date.now()}`,
        profileId,
        status: 'sent',
        note: customNote
          ? { en: customNote, bn: customNote }
          : {
              en: 'Assalamu Alaikum. We appreciated your biodata and would be glad to connect respectfully with your family.',
              bn: 'আসসালামু আলাইকুম। আপনার বায়োডাটা দেখে ভালো লেগেছে। আপনার পরিবারের সাথে পরিচিত হতে আগ্রহী।',
            },
        timestamp: 'Just now',
      };
      return [next, ...prev];
    });
  };

  const ensureConversationForProfile = (profileId: string): string => {
    const existing = conversations.find((c) => c.profileId === profileId);
    if (existing) return existing.id;
    const newId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: newId,
      profileId,
      guardianIncluded: true,
      unreadCount: 0,
      lastUpdated: 'Just now',
      messages: [
        {
          id: `m-${Date.now()}`,
          sender: 'me',
          text: 'Assalamu Alaikum. Thank you for connecting with our family on NIKAH.',
          timestamp: 'Just now',
          read: true,
        },
      ],
    };
    setConversations((prev) => [newConv, ...prev]);
    return newId;
  };

  const respondToInterest = (interestId: string, action: 'accepted' | 'declined') => {
    const target = interests.find((i) => i.id === interestId);
    setInterests((prev) =>
      prev.map((item) =>
        item.id === interestId ? { ...item, status: action, timestamp: 'Just now' } : item
      )
    );
    if (action === 'accepted' && target) {
      ensureConversationForProfile(target.profileId);
    }
  };

  const sendMessage = (conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId) return conv;
        return {
          ...conv,
          lastUpdated: nowLabel,
          messages: [
            ...conv.messages,
            {
              id: `m-${Date.now()}`,
              sender: 'me',
              text: trimmed,
              timestamp: nowLabel,
              read: true,
            },
          ],
        };
      })
    );
  };

  const markConversationRead = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              unreadCount: 0,
              messages: conv.messages.map((m) => ({ ...m, read: true })),
            }
          : conv
      )
    );
  };

  const updatePrivacy = (patch: Partial<PrivacySettings>) => {
    setPrivacy((prev) => ({ ...prev, ...patch }));
  };

  const blockProfile = (profileId: string) => {
    setBlockedIds((prev) => (prev.includes(profileId) ? prev : [...prev, profileId]));
    setShortlistedIds((prev) => prev.filter((id) => id !== profileId));
  };

  const unblockProfile = (profileId: string) => {
    setBlockedIds((prev) => prev.filter((id) => id !== profileId));
  };

  const reportProfile = (profileId: string, _reason: string) => {
    setReportedIds((prev) => (prev.includes(profileId) ? prev : [...prev, profileId]));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const unreadMessagesCount = useMemo(
    () => conversations.reduce((acc, c) => acc + c.unreadCount, 0),
    [conversations]
  );

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <AppStateContext.Provider
      value={{
        auth,
        loginWithPhone,
        loginAsDemoUser,
        logout,
        completeOnboarding,
        userBiodata,
        updateUserBiodata,
        setAccountType,
        profileCompletionPercent,
        profiles: MOCK_PROFILES,
        visibleProfiles,
        getProfileById,
        shortlistedIds,
        toggleShortlist,
        interests,
        getInterestForProfile,
        sendInterest,
        respondToInterest,
        conversations,
        unreadMessagesCount,
        sendMessage,
        markConversationRead,
        ensureConversationForProfile,
        privacy,
        updatePrivacy,
        blockedIds,
        blockProfile,
        unblockProfile,
        reportedIds,
        reportProfile,
        notifications,
        unreadNotificationsCount,
        markAllNotificationsRead,
        markNotificationRead,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
