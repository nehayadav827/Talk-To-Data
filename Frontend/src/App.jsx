import React, { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Sidebar from "./Components/Sidebar";
import Home from "./Pages/Home";
import Chat from "./Pages/Chat";
import Upload from "./Pages/Upload";
import History from "./Pages/History";
import Documentation from "./Components/Documentation";
import APIReference from "./Components/APIReference";
import { SessionProvider } from "./context/SessionContext";

export default function App() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <SessionProvider>
      <BrowserRouter>
        <div
          className="flex min-h-screen text-zinc-100"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 10% 0%, #1a0535 0%, #08021a 40%, #050010 100%)",
            fontFamily: "'DM Sans', 'Inter', system-ui, sans-serif",
          }}
        >
          <Sidebar
            collapsed={collapsed}
            onToggle={() => setCollapsed((v) => !v)}
          />
          <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/upload" element={<Upload />} />
              <Route path="/history" element={<History />} />
              <Route path="/documentation" element={<Documentation />} />
              <Route path="/api-reference" element={<APIReference />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </SessionProvider>
  );
}
