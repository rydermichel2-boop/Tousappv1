import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useColorScheme,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ClipboardList, MessageCircle, Search, Settings } from 'lucide-react-native';
import { getStoredToken, mobileApi, saveStoredToken } from './src/api';
import { DARK_THEME, LIGHT_THEME } from './src/theme';
import {
  ActivityItem,
  Business,
  ChatThread,
  MobileTab,
  Product,
  UserSession,
} from './src/types';
import { AuthScreen } from './src/screens/AuthScreen';
import { ChatsScreen } from './src/screens/ChatsScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { ActivityScreen } from './src/screens/ActivityScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

function nowShort(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const systemScheme = useColorScheme();
  const [darkMode, setDarkMode] = useState(systemScheme === 'dark');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserSession | null>(null);
  const [tab, setTab] = useState<MobileTab>('chats');
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);

  const theme = darkMode ? DARK_THEME : LIGHT_THEME;

  const hydrate = async () => {
    setLoading(true);
    const savedToken = await getStoredToken();
    if (savedToken) {
      const meRes = await mobileApi.me();
      if (meRes.ok && meRes.data?.user) {
        setUser(meRes.data.user);
      } else if (meRes.status === 401) {
        await saveStoredToken(null);
        setUser(null);
      }
    }
    const res = await mobileApi.bootstrap();
    if (res.ok) {
      setBusinesses(res.data.businesses || []);
      setChats(res.data.chats || []);
      setActivity(res.data.activity || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    hydrate();
  }, []);

  // Debounced sync to backend when authenticated
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      mobileApi.syncWorkspace({ businesses, chats, activity }).catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, [user, businesses, chats, activity]);

  const myBusiness = useMemo(() => {
    if (user?.businessId) {
      const owned = businesses.find((b) => b.id === user.businessId);
      if (owned) return owned;
    }
    return (
      businesses[0] ?? {
        id: 'biz-placeholder',
        slug: 'mi-comercio',
        name: 'Mi comercio',
        rubro: 'Servicios',
        tagline: '',
        description: '',
        city: 'CABA',
        neighborhood: 'Centro',
        distanceKm: 0,
        verified: false,
        featured: false,
        rating: 5,
        reviewCount: 0,
        responseTimeLabel: '~5 min',
        openToday: true,
        coverImage: '',
        branches: [],
        products: [],
      }
    );
  }, [businesses, user]);

  const handleSendMessage = (chatId: string, text: string) => {
    const time = nowShort();
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              lastTimestamp: time,
              messages: [
                ...c.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'user',
                  senderName: user?.name || 'Yo',
                  text,
                  timestamp: time,
                },
              ],
            }
          : c,
      ),
    );
  };

  const handleOrderProduct = (business: Business, product: Product) => {
    const newItem: ActivityItem = {
      id: `act-${Date.now()}`,
      kind: 'pedido',
      businessId: business.id,
      businessName: business.name,
      title: product.name,
      detail: `Pedido iniciado desde app móvil (${product.category}).`,
      amount: product.price,
      status: 'Pendiente',
      createdAt: `Hoy · ${nowShort()}`,
    };
    setActivity((prev) => [newItem, ...prev]);
    setTab('actividad');
  };

  const handleAddProduct = (product: Omit<Product, 'id' | 'businessId'>) => {
    const created: Product = {
      ...product,
      id: `prod-${Date.now()}`,
      businessId: myBusiness.id,
    };
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === myBusiness.id ? { ...b, products: [created, ...b.products] } : b,
      ),
    );
  };

  const handleBulkImportProducts = (rows: Omit<Product, 'id' | 'businessId'>[]) => {
    const created = rows.map((r, i) => ({
      ...r,
      id: `bulk-${Date.now()}-${i}`,
      businessId: myBusiness.id,
    }));
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === myBusiness.id ? { ...b, products: [...created, ...b.products] } : b,
      ),
    );
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await mobileApi.changePassword(currentPassword, newPassword);
    if (!res.ok || !res.data?.token) {
      return { ok: false, error: res.error || 'No se pudo actualizar la contraseña.' };
    }
    await saveStoredToken(res.data.token);
    return { ok: true };
  };

  const handleLogoutAll = async () => {
    await mobileApi.logoutAll().catch(() => {});
    await saveStoredToken(null);
    setUser(null);
  };

  const handleSignOut = async () => {
    await mobileApi.logout().catch(() => {});
    await saveStoredToken(null);
    setUser(null);
  };

  if (loading) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={[styles.center, { backgroundColor: theme.bg }]}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={{ marginTop: 12, color: theme.textMuted, fontSize: 13 }}>
            Conectando con tousapp.com.ar...
          </Text>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  if (!user) {
    return (
      <SafeAreaProvider>
        <StatusBar style={darkMode ? 'light' : 'dark'} />
        <AuthScreen
          theme={theme}
          businesses={businesses}
          onAuthenticated={(loggedUser, createdBusiness) => {
            if (createdBusiness) {
              setBusinesses((prev) => [createdBusiness, ...prev]);
            }
            setUser(loggedUser);
            hydrate();
          }}
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top', 'bottom']}>
        <View style={styles.content}>
          {tab === 'chats' && (
            <ChatsScreen theme={theme} chats={chats} onSendMessage={handleSendMessage} />
          )}
          {tab === 'buscar' && (
            <SearchScreen
              theme={theme}
              businesses={businesses}
              onOrderProduct={handleOrderProduct}
            />
          )}
          {tab === 'actividad' && <ActivityScreen theme={theme} activity={activity} />}
          {tab === 'ajustes' && (
            <SettingsScreen
              theme={theme}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((v) => !v)}
              user={user}
              myBusiness={myBusiness}
              onAddProduct={handleAddProduct}
              onBulkImportProducts={handleBulkImportProducts}
              onChangePassword={handleChangePassword}
              onUserUpdated={(updated) => setUser(updated)}
              onLogoutAll={handleLogoutAll}
              onSignOut={handleSignOut}
            />
          )}
        </View>

        <View
          style={[
            styles.tabBar,
            { backgroundColor: theme.surface, borderTopColor: theme.border },
          ]}
        >
          {(
            [
              { id: 'chats', label: 'Chats', Icon: MessageCircle },
              { id: 'buscar', label: 'Buscar', Icon: Search },
              { id: 'actividad', label: 'Actividad', Icon: ClipboardList },
              { id: 'ajustes', label: 'Ajustes', Icon: Settings },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <TouchableOpacity key={id} onPress={() => setTab(id)} style={styles.tabBtn}>
                <Icon size={21} color={active ? theme.primary : theme.textMuted} />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: active ? '700' : '500',
                    color: active ? theme.primary : theme.textMuted,
                  }}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 8,
  },
  tabBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
});
