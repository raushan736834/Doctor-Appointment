import { createContext, useContext, useReducer, useEffect, useState } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationAPI as api } from "./NotificationAPI";
import { useAuth } from "../GlobalComponent/AuthProvider";
const NotificationContext = createContext(null);
const inboxKey = ["notifications", "inbox"];
const countKey = ["notifications", "unread"];

// Only the dashboard reads pages. Other routes need just the badge count.
export function useInbox() {
  const result = useInfiniteQuery({
    queryKey: inboxKey,
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) => api.page(pageParam, signal),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 0,
  });
  const items = result.data?.pages.flatMap((p) => p.items) ?? [];
  return {
    notifications: [...new Map(items.map((n) => [n.id, n])).values()],
    pending: result.isPending,
    failed: result.isError,
    more: result.hasNextPage,
    loading: result.isFetching,
    loadMore: () => result.fetchNextPage(),
  };
}

function desktop(item) {
  if (window.Notification?.permission !== "granted") return;
  try {
    const banner = new Notification("HeyDoctor", {
      body: "You have a new notification.",
      tag: "inbox-" + item.id,
    });
    banner.onclick = () => {
      window.focus();
      banner.close();
    };
    setTimeout(() => banner.close(), 5000);
  } catch {
    /* Some mobile browsers require a service worker. */
  }
}
export function NotificationProvider({ children, userEmail }) {
  const { accessToken } = useAuth();
  const client = useQueryClient();
  const [connected, setConnected] = useState(false);
  const [attempt, reconnect] = useReducer((n) => n + 1, 0);
  const [actionError, setError] = useState(false);
  const count = useQuery({
    queryKey: countKey,
    enabled: Boolean(userEmail && accessToken),
    queryFn: ({ signal }) => api.count(userEmail, signal),
    refetchInterval: 60000,
  });
  const refreshNotifications = () => {
    setError(false);
    client.invalidateQueries({ queryKey: ["notifications"] });
  };
  useEffect(() => {
    if (!userEmail || !accessToken) return;
    let active = true,
      socket,
      timer;
    let previouslyConnected = false;
    const seen = new Set();
    import("./SocketService")
      .then(({ default: service }) => {
        if (!active) return;
        socket = service;
        socket.connect(
          userEmail,
          (item) => {
            if (!active || !item?.id || seen.has(item.id) || item.userEmail !== userEmail) return;
            seen.add(item.id);
            if (seen.size > 100) seen.delete(seen.values().next().value);
            desktop(item);
            if(item.appointmentId) client.invalidateQueries({queryKey:["doctorSchedule"]});
            refreshNotifications();
          },
          accessToken,
        );
        timer = setInterval(() => {
          const live = socket.isConnected();
          if (live && !previouslyConnected) refreshNotifications();
          previouslyConnected = live;
          setConnected(live);
        }, 1000);
      })
      .catch(() => {
        if (active) setConnected(false);
      });
    return () => {
      active = false;
      clearInterval(timer);
      socket?.disconnect();
      setConnected(false);
    };
  }, [userEmail, accessToken, attempt, client]);

  async function mark(id) {
    try {
      if (id == null) await api.markAllAsRead(userEmail);
      else await api.markAsRead(id);
      refreshNotifications();
    } catch {
      setError(true);
    }
  }
  return (
    <NotificationContext.Provider
      value={{
        unreadCount: count.data ?? 0,
        connected,
        actionError: actionError || count.isError,
        markAsRead: mark,
        markAllAsRead: () => mark(),
        reconnect,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
export function useNotifications() {
  const value = useContext(NotificationContext);
  if (!value) throw new Error("NotificationProvider required");
  return value;
}
