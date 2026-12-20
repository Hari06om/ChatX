import { createContext, useContext, useEffect, useState } from 'react';
import { StreamChat } from 'stream-chat';
import { StreamVideoClient } from '@stream-io/video-react-sdk';
import { streamApi } from '../services/api';
import { assetUrl } from '../utils/format';
import { useAuth } from './AuthContext';

const StreamContext = createContext(null);

/**
 * Connects the logged-in user to Stream Chat and Stream Video.
 * Tokens are minted by our backend (the Stream secret never reaches the browser)
 * and refreshed automatically through the token providers.
 */
export function StreamProvider({ children }) {
  const { user } = useAuth();
  const [chatClient, setChatClient] = useState(null);
  const [videoClient, setVideoClient] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    let chat;
    let video;
    const streamUser = { id: user._id, name: user.name, image: assetUrl(user.profilePicture) || undefined };

    (async () => {
      try {
        setError(null);
        const { apiKey } = await streamApi.chatToken();
        chat = new StreamChat(apiKey, { timeout: 10000 });
        await chat.connectUser(streamUser, async () => (await streamApi.chatToken()).token);
        // a fresh instance per mount: a cached one may already be disconnected by a previous cleanup
        video = new StreamVideoClient(apiKey);
        await video.connectUser(streamUser, async () => (await streamApi.videoToken()).token);
        if (cancelled) {
          chat.disconnectUser();
          video.disconnectUser();
          return;
        }
        setChatClient(chat);
        setVideoClient(video);
      } catch (e) {
        if (!cancelled) setError(e.message || 'Could not connect to Stream');
      }
    })();

    return () => {
      cancelled = true;
      setChatClient(null);
      setVideoClient(null);
      chat?.disconnectUser().catch(() => {});
      video?.disconnectUser().catch(() => {});
    };
  }, [user?._id]); // eslint-disable-line react-hooks/exhaustive-deps


  return <StreamContext.Provider value={{ chatClient, videoClient, error }}>{children}</StreamContext.Provider>;
}

export const useStream = () => useContext(StreamContext);
