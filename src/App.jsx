import { useState } from 'react';
import { isAdmin } from './familyMembers';
import LoginScreen from './components/LoginScreen';
import AppShell from './components/AppShell';
import HomeDashboard from './components/HomeDashboard';
import FamilyCalendar from './components/FamilyCalendar';
import ChoresManager from './components/ChoresManager';
import FinanceManager from './components/FinanceManager';
import ShoppingList from './components/ShoppingList';
import FamilyDiary from './components/FamilyDiary';

export default function App() {
  const [currentUser, setCurrentUser] = useState(
    () => localStorage.getItem('family_os_user') || ''
  );
  const [activeTab, setActiveTab] = useState('home');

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

  // Chưa đăng nhập -> Hiện màn hình Login
  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const userIsAdmin = isAdmin(currentUser);

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      currentUser={currentUser}
      onLogout={handleLogout}
      userIsAdmin={userIsAdmin}
    >
      {activeTab === 'home' && (
        <HomeDashboard currentUser={currentUser} onNavigate={setActiveTab} />
      )}
      {activeTab === 'calendar' && (
        <FamilyCalendar currentUser={currentUser} userIsAdmin={userIsAdmin} />
      )}
      {activeTab === 'chores' && (
        <ChoresManager currentUser={currentUser} userIsAdmin={userIsAdmin} />
      )}
      {activeTab === 'finance' && userIsAdmin && (
        <FinanceManager currentUser={currentUser} />
      )}
      {activeTab === 'shopping' && (
        <ShoppingList currentUser={currentUser} userIsAdmin={userIsAdmin} />
      )}
      {activeTab === 'diary' && (
        <FamilyDiary currentUser={currentUser} userIsAdmin={userIsAdmin} />
      )}
    </AppShell>
  );
}
