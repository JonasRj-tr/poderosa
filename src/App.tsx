/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import AdminPage from './pages/AdminPage';
import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './lib/firebase';
import { Settings } from './types';

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    // Escuta as configurações globais
    const unsub = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) {
        setSettings(doc.data() as Settings);
      }
    });
    return () => unsub();
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage settings={settings} />} />
        <Route path="/admin" element={<AdminPage settings={settings} />} />
      </Routes>
    </Router>
  );
}
