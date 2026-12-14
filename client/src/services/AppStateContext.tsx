import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_USER_BIODATA,
  INITIAL_CONVERSATIONS,
  INITIAL_INTERESTS,
  INITIAL_NOTIFICATIONS,
  MOCK_PROFILES,
} from '../data/mockProfiles';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { sanitizeProfileForViewer } from '../utils/photoPrivacy';
import {
  ApiError,
  buildWebSocketUrl,
  clearAccessToken,
  getAccessToken,
  isApiConfigured,
  setAccessToken,
} from '../lib/apiClient';
import { nikahApi, type AuthSessionResponse, type OtpRequestResponse } from './api/nikahApi';
import type {
  AccountFor,
  BiodataProfile,
  BiodataReviewStatus,
  ChatMessage,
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
  isAdmin: boolean;
}

interface AppStateContextValue {
  apiConnected: boolean;
  isHydrating: boolean;
  auth: AuthState;
  requestOtp: (phone: string) => Promise<OtpRequestResponse>;
  verifyOtpAndLogin: (phone: string, code: string) => Promise<AuthSessionResponse>;
  loginWithPhone: (phone: string, existingAccount?: boolean) => void;
  loginAsDemoUser: () => Promise<void>;
  refreshFromServer: () => Promise<void>;
  logout: () => void;
  completeOnboarding: () => Promise<void>;

  userBiodata: UserBiodataDraft;
  biodataReview: BiodataReviewStatus;
  accountSuspended: boolean;
  suspensionNote: string | null;
  updateUserBiodata: (patch: Partial<UserBiodataDraft>) => void;
  setAccountType: (managedBy: AccountFor, guardianRelation?: GuardianRelation) => void;
  profileCompletionPercent: number;

  profiles: BiodataProfile[];
  visibleProfiles: BiodataProfile[];
  getProfileById: (id: string) => BiodataProfile | undefined;
  loadProfileById: (id: string) => Promise<BiodataProfile | undefined>;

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
  requireLoginForPhoto: true,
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
  const raw = Math.round((filled / checks.length) * 100);
  return Math.min(100, Math.max(15, raw));
}

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const apiConnected = isApiConfigured();
  const [isHydrating, setIsHydrating] = useState(false);

  const [auth, setAuth] = useLocalStorage<AuthState>('nikah_auth_v1', {
    isAuthenticated: false,
    phone: '+880 1711 220 489',
    onboardingCompleted: false,
    isAdmin: false,
  });

  const [rawProfiles, setProfiles] = useState<BiodataProfile[]>(
    apiConnected ? [] : MOCK_PROFILES
  );
  const [biodataReview, setBiodataReview] = useState<BiodataReviewStatus>({
    status: 'unreviewed',
    note: null,
    updatedAt: null,
  });
  const [accountSuspended, setAccountSuspended] = useState(false);
  const [suspensionNote, setSuspensionNote] = useState<string | null>(null);

  const [rawUserBiodata, setUserBiodata] = useLocalStorage<UserBiodataDraft>(
    'nikah_user_biodata_v1',
    {
      ...DEFAULT_USER_BIODATA,
      lifestyleNotes: '',
      religiousNotes: '',
      sscYear: '',
      hscYear: '',
    }
  );

  const [rawShortlistedIds, setShortlistedIds] = useLocalStorage<string[]>(
    'nikah_shortlist_v1',
    ['bd-1042']
  );

  const [rawInterests, setInterests] = useLocalStorage<InterestRecord[]>(
    'nikah_interests_v1',
    INITIAL_INTERESTS
  );

  const [rawConversations, setConversations] = useLocalStorage<Conversation[]>(
    'nikah_conversations_v1',
    INITIAL_CONVERSATIONS
  );

  const [rawPrivacy, setPrivacy] = useLocalStorage<PrivacySettings>(
    'nikah_privacy_v1',
    DEFAULT_PRIVACY
  );

  const [rawBlockedIds, setBlockedIds] = useLocalStorage<string[]>('nikah_blocked_v1', []);
  const [reportedIds, setReportedIds] = useLocalStorage<string[]>('nikah_reported_v1', []);
  const [rawNotifications, setNotifications] = useLocalStorage<NotificationItem[]>(
    'nikah_notifications_v1',
    INITIAL_NOTIFICATIONS
  );

  const privacy = useMemo<PrivacySettings>(
    () => ({
      ...DEFAULT_PRIVACY,
      ...rawPrivacy,
      requireLoginForPhoto: rawPrivacy.requireLoginForPhoto ?? true,
    }),
    [rawPrivacy]
  );

  const userBiodata = useMemo<UserBiodataDraft>(
    () => ({
      ...DEFAULT_USER_BIODATA,
      ...rawUserBiodata,
      requireLoginForPhoto:
        rawUserBiodata.requireLoginForPhoto ?? privacy.requireLoginForPhoto ?? true,
      profileVisibility: rawUserBiodata.profileVisibility ?? privacy.profileVisibility,
      discoverableInSearch:
        rawUserBiodata.discoverableInSearch ?? privacy.discoverableInSearch,
      showGuardianContactFirst:
        rawUserBiodata.showGuardianContactFirst ?? privacy.showGuardianContactFirst,
    }),
    [rawUserBiodata, privacy]
  );

  const shortlistedIds = auth.isAuthenticated ? rawShortlistedIds : [];
  const interests = auth.isAuthenticated ? rawInterests : [];
  const conversations = auth.isAuthenticated ? rawConversations : [];
  const blockedIds = auth.isAuthenticated ? rawBlockedIds : [];
  const notifications = auth.isAuthenticated ? rawNotifications : [];

  const latestBiodataRef = useRef<UserBiodataDraft>(userBiodata);
  latestBiodataRef.current = userBiodata;
  const biodataSyncTimerRef = useRef<number | null>(null);
  const convIdMapRef = useRef<Record<string, string>>({});

  const refreshPublicProfiles = useCallback(async () => {
    if (!apiConnected) {
      setProfiles(MOCK_PROFILES);
      return;
    }
    setIsHydrating(true);
    try {
      const data = await nikahApi.discoverBiodata();
      setProfiles(data);
    } catch {
      // Fallback to local mock profiles (sanitized for guests) if remote API is unreachable
      setProfiles(MOCK_PROFILES);
    } finally {
      setIsHydrating(false);
    }
  }, [apiConnected]);

  const refreshFromServer = useCallback(async () => {
    if (!apiConnected || !getAccessToken()) return;
    setIsHydrating(true);
    try {
      const data = await nikahApi.getBootstrap();
      setAuth({
        isAuthenticated: true,
        phone: data.phone,
        onboardingCompleted: data.onboardingCompleted,
        isAdmin: data.isAdmin,
      });
      setUserBiodata(data.userBiodata);
      setBiodataReview(data.biodataReview);
      setAccountSuspended(data.accountSuspended);
      setSuspensionNote(data.suspensionNote);
      setPrivacy(data.privacy);
      setProfiles(data.profiles);
      setShortlistedIds(data.shortlistedIds);
      setInterests(data.interests);
      setConversations(data.conversations);
      setBlockedIds(data.blockedIds);
      setNotifications(data.notifications);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAccessToken();
        setAuth((prev) => ({ ...prev, isAuthenticated: false }));
      }
    } finally {
      setIsHydrating(false);
    }
  }, [
    apiConnected,
    setAuth,
    setBlockedIds,
    setConversations,
    setInterests,
    setNotifications,
    setPrivacy,
    setShortlistedIds,
    setUserBiodata,
  ]);

  // Hydrate authenticated session or public discovery on startup when FastAPI backend is configured
  useEffect(() => {
    if (!apiConnected) return;
    if (auth.isAuthenticated) {
      if (!getAccessToken()) {
        setAuth((prev) => ({ ...prev, isAuthenticated: false }));
        void refreshPublicProfiles();
        return;
      }
      void refreshFromServer();
    } else {
      void refreshPublicProfiles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiConnected]);

  // Subscribe to FastAPI WebSocket for real-time incoming messages
  useEffect(() => {
    if (!apiConnected || !auth.isAuthenticated) return;
    const token = getAccessToken();
    if (!token) return;

    const wsUrl = buildWebSocketUrl(`/ws/messages?token=${encodeURIComponent(token)}`);
    if (!wsUrl) return;

    let socket: WebSocket | null = null;
    try {
      socket = new WebSocket(wsUrl);
      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as {
            type?: string;
            conversationId?: string;
            message?: ChatMessage;
          };
          if (payload.type === 'new_message' && payload.conversationId && payload.message) {
            const incoming = payload.message;
            setConversations((prev) => {
              const exists = prev.some((c) => c.id === payload.conversationId);
              if (!exists) {
                void refreshFromServer();
                return prev;
              }
              return prev.map((conv) => {
                if (conv.id !== payload.conversationId) return conv;
                if (conv.messages.some((m) => m.id === incoming.id)) return conv;
                return {
                  ...conv,
                  unreadCount: conv.unreadCount + 1,
                  lastUpdated: incoming.timestamp,
                  messages: [...conv.messages, incoming],
                };
              });
            });
          }
        } catch {
          // Ignore malformed frames
        }
      };
    } catch {
      // Ignore WebSocket startup errors
    }

    return () => {
      if (socket && socket.readyState <= WebSocket.OPEN) {
        socket.close();
      }
    };
  }, [apiConnected, auth.isAuthenticated, refreshFromServer, setConversations]);

  const scheduleBiodataSync = useCallback(
    (nextDraft: UserBiodataDraft, immediate = false, onboardingCompleted?: boolean) => {
      if (!apiConnected || !getAccessToken()) return;
      if (biodataSyncTimerRef.current !== null) {
        window.clearTimeout(biodataSyncTimerRef.current);
        biodataSyncTimerRef.current = null;
      }
      const run = () => {
        void nikahApi
          .updateMyBiodata({
            ...nextDraft,
            ...(onboardingCompleted !== undefined ? { onboardingCompleted } : {}),
          })
          .catch(() => {
            // Keep optimistic local draft if offline
          });
      };
      if (immediate) {
        run();
      } else {
        biodataSyncTimerRef.current = window.setTimeout(run, 600);
      }
    },
    [apiConnected]
  );

  const requestOtp = async (phone: string): Promise<OtpRequestResponse> => {
    if (apiConnected) {
      return nikahApi.requestOtp(phone);
    }
    return { phone, expiresInSeconds: 300, demoCode: '123456' };
  };

  const verifyOtpAndLogin = async (phone: string, code: string): Promise<AuthSessionResponse> => {
    if (apiConnected) {
      const session = await nikahApi.verifyOtp(phone, code);
      setAccessToken(session.accessToken);
      setAuth({
        isAuthenticated: true,
        phone: session.phone,
        onboardingCompleted: session.onboardingCompleted,
        isAdmin: session.isAdmin,
      });
      await refreshFromServer();
      return session;
    }
    const existing = false;
    setAuth({
      isAuthenticated: true,
      phone,
      onboardingCompleted: existing,
      isAdmin: false,
    });
    return {
      accessToken: 'local-demo-token',
      tokenType: 'bearer',
      userId: 'local-demo',
      phone,
      onboardingCompleted: existing,
      isAdmin: false,
    };
  };

  const loginWithPhone = (phone: string, existingAccount = false) => {
    setAuth({
      isAuthenticated: true,
      phone,
      onboardingCompleted: existingAccount,
      isAdmin: false,
    });
  };

  const loginAsDemoUser = async (): Promise<void> => {
    if (apiConnected) {
      const session = await nikahApi.demoLogin();
      setAccessToken(session.accessToken);
      setAuth({
        isAuthenticated: true,
        phone: session.phone,
        onboardingCompleted: session.onboardingCompleted,
        isAdmin: session.isAdmin,
      });
      await refreshFromServer();
      return;
    }

    setAuth({
      isAuthenticated: true,
      phone: '+880 1711 220 489',
      onboardingCompleted: true,
      isAdmin: false,
    });
  };

  const logout = () => {
    clearAccessToken();
    setBiodataReview({ status: 'unreviewed', note: null, updatedAt: null });
    setAccountSuspended(false);
    setSuspensionNote(null);
    setAuth((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
    if (apiConnected) {
      setProfiles([]);
      void refreshPublicProfiles();
    } else {
      setProfiles(MOCK_PROFILES);
    }
  };

  const completeOnboarding = async () => {
    if (biodataSyncTimerRef.current !== null) {
      window.clearTimeout(biodataSyncTimerRef.current);
      biodataSyncTimerRef.current = null;
    }
    if (apiConnected) {
      if (!getAccessToken()) {
        throw new ApiError(401, 'Your session has expired. Please sign in again.');
      }
      await nikahApi.updateMyBiodata({
        ...latestBiodataRef.current,
        onboardingCompleted: true,
      });
    }
    setAuth((prev) => ({
      ...prev,
      isAuthenticated: true,
      onboardingCompleted: true,
    }));
  };

  const updateUserBiodata = (patch: Partial<UserBiodataDraft>) => {
    setUserBiodata((prev) => {
      const next = { ...prev, ...patch };
      latestBiodataRef.current = next;
      scheduleBiodataSync(next, false);
      return next;
    });
    const privacyPatch: Partial<PrivacySettings> = {};
    if (patch.photoPrivacy !== undefined) privacyPatch.photoPrivacy = patch.photoPrivacy;
    if (patch.requireLoginForPhoto !== undefined)
      privacyPatch.requireLoginForPhoto = patch.requireLoginForPhoto;
    if (patch.contactPrivacy !== undefined) privacyPatch.contactPrivacy = patch.contactPrivacy;
    if (patch.profileVisibility !== undefined)
      privacyPatch.profileVisibility = patch.profileVisibility;
    if (patch.discoverableInSearch !== undefined)
      privacyPatch.discoverableInSearch = patch.discoverableInSearch;
    if (patch.showGuardianContactFirst !== undefined)
      privacyPatch.showGuardianContactFirst = patch.showGuardianContactFirst;
    if (Object.keys(privacyPatch).length > 0) {
      setPrivacy((prev) => ({ ...prev, ...privacyPatch }));
    }
  };

  const setAccountType = (managedBy: AccountFor, guardianRelation?: GuardianRelation) => {
    updateUserBiodata({
      managedBy,
      guardianRelation: managedBy === 'someone_else' ? guardianRelation : undefined,
    });
  };

  const profileCompletionPercent = useMemo(() => {
    const score = computeCompletion(userBiodata);
    if (
      !userBiodata.lifestyleNotes &&
      !userBiodata.religiousNotes &&
      userBiodata.fullName === DEFAULT_USER_BIODATA.fullName
    ) {
      return 75;
    }
    return score;
  }, [userBiodata]);

  const profiles = useMemo(
    () =>
      rawProfiles.map((p) => {
        const isConnected =
          auth.isAuthenticated &&
          interests.some((i) => i.profileId === p.id && i.status === 'accepted');
        return sanitizeProfileForViewer(p, {
          isAuthenticated: auth.isAuthenticated,
          isConnected,
          isViewerVerified: false,
        });
      }),
    [rawProfiles, auth.isAuthenticated, interests]
  );

  const visibleProfiles = useMemo(
    () => profiles.filter((p) => !blockedIds.includes(p.id)),
    [profiles, blockedIds]
  );

  const getProfileById = useCallback(
    (id: string) => profiles.find((p) => p.id === id),
    [profiles]
  );

  const loadProfileById = useCallback(
    async (id: string): Promise<BiodataProfile | undefined> => {
      const existing = profiles.find((p) => p.id === id);
      if (existing) return existing;
      if (!apiConnected) return undefined;
      try {
        const fetched = await nikahApi.getBiodataDetail(id);
        setProfiles((prev) => {
          if (prev.some((item) => item.id === fetched.id)) {
            return prev.map((item) => (item.id === fetched.id ? fetched : item));
          }
          return [fetched, ...prev];
        });
        return sanitizeProfileForViewer(fetched, {
          isAuthenticated: auth.isAuthenticated,
          isConnected: false,
          isViewerVerified: false,
        });
      } catch {
        return undefined;
      }
    },
    [profiles, apiConnected, auth.isAuthenticated]
  );

  const toggleShortlist = (profileId: string) => {
    if (!auth.isAuthenticated) return false;
    let added = false;
    setShortlistedIds((prev) => {
      if (prev.includes(profileId)) {
        added = false;
        return prev.filter((id) => id !== profileId);
      }
      added = true;
      return [profileId, ...prev];
    });
    if (apiConnected && getAccessToken()) {
      void nikahApi.toggleShortlist(profileId).catch(() => {
        // Revert via refresh if backend rejects
        void refreshFromServer();
      });
    }
    return added;
  };

  const getInterestForProfile = (profileId: string) =>
    interests.find((item) => item.profileId === profileId);

  const sendInterest = (profileId: string, customNote?: string) => {
    if (!auth.isAuthenticated) return;
    const tempId = `int-${Date.now()}`;
    setInterests((prev) => {
      const existing = prev.find((i) => i.profileId === profileId);
      if (existing) return prev;
      const next: InterestRecord = {
        id: tempId,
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

    if (apiConnected && getAccessToken()) {
      void nikahApi
        .sendInterest(profileId, customNote)
        .then((created) => {
          setInterests((prev) => prev.map((item) => (item.id === tempId ? created : item)));
        })
        .catch(() => {
          void refreshFromServer();
        });
    }
  };

  const ensureConversationForProfile = (profileId: string): string => {
    const existing = conversations.find((c) => c.profileId === profileId);
    if (existing) return existing.id;
    const tempId = `conv-${Date.now()}`;
    const newConv: Conversation = {
      id: tempId,
      profileId,
      guardianIncluded: true,
      unreadCount: 0,
      lastUpdated: 'Just now',
      messages: apiConnected
        ? []
        : [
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

    if (apiConnected && getAccessToken()) {
      void nikahApi
        .ensureConversationForProfile(profileId)
        .then((serverConv) => {
          convIdMapRef.current[tempId] = serverConv.id;
          setConversations((prev) =>
            prev.map((c) => (c.id === tempId ? serverConv : c))
          );
        })
        .catch(() => {
          // Keep optimistic thread if offline
        });
    }

    return tempId;
  };

  const respondToInterest = (interestId: string, action: 'accepted' | 'declined') => {
    const target = interests.find((i) => i.id === interestId);
    setInterests((prev) =>
      prev.map((item) =>
        item.id === interestId ? { ...item, status: action, timestamp: 'Just now' } : item
      )
    );
    if (action === 'accepted' && target && !apiConnected) {
      ensureConversationForProfile(target.profileId);
    }

    if (apiConnected && getAccessToken()) {
      void nikahApi
        .respondToInterest(interestId, action)
        .then(() => {
          // Refresh to pull newly unlocked guardian contact and server-created conversation
          if (action === 'accepted') {
            void refreshFromServer();
          }
        })
        .catch(() => {
          void refreshFromServer();
        });
    }
  };

  const sendMessage = (conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const resolvedId = convIdMapRef.current[conversationId] ?? conversationId;
    const tempMsgId = `m-${Date.now()}`;
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });

    setConversations((prev) =>
      prev.map((conv) => {
        if (conv.id !== conversationId && conv.id !== resolvedId) return conv;
        return {
          ...conv,
          lastUpdated: nowLabel,
          messages: [
            ...conv.messages,
            {
              id: tempMsgId,
              sender: 'me',
              text: trimmed,
              timestamp: nowLabel,
              read: true,
            },
          ],
        };
      })
    );

    if (apiConnected && getAccessToken()) {
      void nikahApi
        .sendMessage(resolvedId, trimmed)
        .then((saved) => {
          setConversations((prev) =>
            prev.map((conv) => {
              if (conv.id !== conversationId && conv.id !== resolvedId) return conv;
              return {
                ...conv,
                lastUpdated: saved.timestamp,
                messages: conv.messages.map((m) => (m.id === tempMsgId ? saved : m)),
              };
            })
          );
        })
        .catch(() => {
          // Keep optimistic bubble if offline
        });
    }
  };

  const markConversationRead = (conversationId: string) => {
    const resolvedId = convIdMapRef.current[conversationId] ?? conversationId;
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === conversationId || conv.id === resolvedId
          ? {
              ...conv,
              unreadCount: 0,
              messages: conv.messages.map((m) => ({ ...m, read: true })),
            }
          : conv
      )
    );
    if (apiConnected && getAccessToken()) {
      void nikahApi.markConversationRead(resolvedId).catch(() => {});
    }
  };

  const updatePrivacy = (patch: Partial<PrivacySettings>) => {
    setPrivacy((prev) => ({ ...prev, ...patch }));
    const draftPatch: Partial<UserBiodataDraft> = {};
    if (patch.photoPrivacy !== undefined) draftPatch.photoPrivacy = patch.photoPrivacy;
    if (patch.requireLoginForPhoto !== undefined)
      draftPatch.requireLoginForPhoto = patch.requireLoginForPhoto;
    if (patch.contactPrivacy !== undefined) draftPatch.contactPrivacy = patch.contactPrivacy;
    if (patch.profileVisibility !== undefined)
      draftPatch.profileVisibility = patch.profileVisibility;
    if (patch.discoverableInSearch !== undefined)
      draftPatch.discoverableInSearch = patch.discoverableInSearch;
    if (patch.showGuardianContactFirst !== undefined)
      draftPatch.showGuardianContactFirst = patch.showGuardianContactFirst;
    if (Object.keys(draftPatch).length > 0) {
      setUserBiodata((prev) => ({ ...prev, ...draftPatch }));
    }
    if (apiConnected && getAccessToken()) {
      void nikahApi.updatePrivacy(patch).catch(() => {});
    }
  };

  const blockProfile = (profileId: string) => {
    if (!auth.isAuthenticated) return;
    setBlockedIds((prev) => (prev.includes(profileId) ? prev : [...prev, profileId]));
    setShortlistedIds((prev) => prev.filter((id) => id !== profileId));
    if (apiConnected && getAccessToken()) {
      void nikahApi.blockProfile(profileId).catch(() => {});
    }
  };

  const unblockProfile = (profileId: string) => {
    setBlockedIds((prev) => prev.filter((id) => id !== profileId));
    if (apiConnected && getAccessToken()) {
      void nikahApi.unblockProfile(profileId).catch(() => {});
    }
  };

  const reportProfile = (profileId: string, reason: string) => {
    if (!auth.isAuthenticated) return;
    setReportedIds((prev) => (prev.includes(profileId) ? prev : [...prev, profileId]));
    if (apiConnected && getAccessToken()) {
      void nikahApi.reportProfile(profileId, reason).catch(() => {});
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (apiConnected && getAccessToken()) {
      void nikahApi.markAllNotificationsRead().catch(() => {});
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (apiConnected && getAccessToken()) {
      void nikahApi.markNotificationRead(id).catch(() => {});
    }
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
        apiConnected,
        isHydrating,
        auth,
        requestOtp,
        verifyOtpAndLogin,
        loginWithPhone,
        loginAsDemoUser,
        refreshFromServer,
        logout,
        completeOnboarding,
        userBiodata,
        biodataReview,
        accountSuspended,
        suspensionNote,
        updateUserBiodata,
        setAccountType,
        profileCompletionPercent,
        profiles,
        visibleProfiles,
        getProfileById,
        loadProfileById,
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
