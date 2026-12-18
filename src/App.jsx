import { useState } from 'react';
import AppShell from './components/AppShell';
import HomeDashboard from './components/HomeDashboard';
import FamilyCalendar from './components/FamilyCalendar';
import ChoresManager from './components/ChoresManager';
import FinanceManager from './components/FinanceManager';
import ShoppingList from './components/ShoppingList';
import FamilyDiary from './components/FamilyDiary';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [currentUser, setCurrentUser] = useState(
    () => localStorage.getItem('family_os_user') || ''
  );

  const handleSelectUser = (name) => {
    setCurrentUser(name);
    if (name) localStorage.setItem('family_os_user', name);
    else localStorage.removeItem('family_os_user');
  };

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      currentUser={currentUser}
      onSelectUser={handleSelectUser}
    >
      {activeTab === 'home' && (
        <HomeDashboard currentUser={currentUser} onNavigate={setActiveTab} />
      )}
      {activeTab === 'calendar' && (
        <FamilyCalendar currentUser={currentUser} />
      )}
      {activeTab === 'chores' && (
        <ChoresManager currentUser={currentUser} />
      )}
      {activeTab === 'finance' && (
        <FinanceManager currentUser={currentUser} />
      )}
      {activeTab === 'shopping' && (
        <ShoppingList currentUser={currentUser} />
      )}
      {activeTab === 'diary' && (
        <FamilyDiary currentUser={currentUser} />
      )}
    </AppShell>
  );
}