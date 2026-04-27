import React, { createContext, useContext, useState } from "react";

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [sessionId, setSessionId] = useState("default");
  const [sessionInfo, setSessionInfo] = useState(null); // for custom CSV sessions
  const [conversationHistory, setConversationHistory] = useState([]);
  // Controls whether queries go to the custom CSV or the default database
  const [useCustomSource, setUseCustomSource] = useState(false);

  const startSession = (id, info = null) => {
    setSessionId(id);
    setSessionInfo(info);
    setConversationHistory([]);
    // When a new CSV is uploaded, DON'T auto-switch — user must opt in
    setUseCustomSource(false);
  };

  const resetToDefault = () => {
    setSessionId("default");
    setSessionInfo(null);
    setConversationHistory([]);
    setUseCustomSource(false);
  };

  const appendHistory = (userMsg, assistantMsg) => {
    setConversationHistory((prev) => [
      ...prev,
      { role: "user", content: userMsg },
      { role: "assistant", content: assistantMsg },
    ]);
  };

  const clearHistory = () => setConversationHistory([]);

  // The session ID actually used for API calls:
  // - "default" when no custom source or user chose default DB
  // - the CSV session ID when user explicitly opts in
  const activeSessionId =
    useCustomSource && sessionId !== "default" ? sessionId : "default";

  return (
    <SessionContext.Provider
      value={{
        sessionId,
        sessionInfo,
        conversationHistory,
        useCustomSource,
        setUseCustomSource,
        activeSessionId,
        startSession,
        resetToDefault,
        appendHistory,
        clearHistory,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export const useSession = () => useContext(SessionContext);
