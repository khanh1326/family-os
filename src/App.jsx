import { useState } from 'react';
import { isAdmin } from './familyMembers';
import LoginScreen from './components/LoginScreen';
import AppShell from './components/AppShell';
import HomeDashboard from './components/HomeDashboard';
import FamilyCalendar from './components/FamilyCalendar';
import ChoresManager from './components/ChoresManager';
import HealthManager from './components/HealthManager';
import WorkManager from './components/WorkManager';
import FinanceManager from './components/FinanceManager';
import ShoppingList from './components/ShoppingList';
import FamilyDiary from './components/FamilyDiary';

export default function App() {
  const [currentUser, setCurrentUser] = useState(
    () => localStorage.getItem('family_os_user') || ''
  );
  const [activeTab, setActiveTab] = useState('home');
  const [calendarSubTab, setCalendarSubTab] = useState('calendar');

  const userIsAdmin = isAdmin(currentUser);

  function handleLogin(name) {
    localStorage.setItem('family_os_user', name);
    setCurrentUser(name);
    setActiveTab('home');
  }

  function handleLogout() {
    localStorage.removeItem('family_os_user');
    setCurrentUser('');
    setActiveTab('home');
  }

  function handleNavigate(tab, subTab = 'calendar') {
    setActiveTab(tab);
    if (tab === 'calendar') {
      setCalendarSubTab(subTab);
    }
  }

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={(tab) => handleNavigate(tab, 'calendar')}
      currentUser={currentUser}
      onLogout={handleLogout}
      userIsAdmin={userIsAdmin}
    >
      {activeTab === 'home' && (
        <HomeDashboard currentUser={currentUser} onNavigate={handleNavigate} />
      )}
      {activeTab === 'calendar' && (
        <FamilyCalendar
          currentUser={currentUser}
          userIsAdmin={userIsAdmin}
          initialTab={calendarSubTab}
        />
      )}
      {activeTab === 'chores' && (
        <ChoresManager currentUser={currentUser} userIsAdmin={userIsAdmin} />
      )}
      {activeTab === 'health' && (
        <HealthManager currentUser={currentUser} userIsAdmin={userIsAdmin} />
      )}
      {activeTab === 'work' && userIsAdmin && (
        <WorkManager currentUser={currentUser} />
      )}
      {activeTab === 'finance' && userIsAdmin && (
        <FinanceManager currentUser={currentUser} />
      )}
      {activeTab === 'shopping' && (
        <ShoppingList currentUser={currentUser} />
      )}
      {activeTab === 'diary' && <FamilyDiary currentUser={currentUser} />}
    </AppShell>
  );
}
