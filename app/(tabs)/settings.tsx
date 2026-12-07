import { useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import {
  isSupportedCurrency,
  SUPPORTED_CURRENCIES,
  type DisplayCurrency,
} from '@/lib/currency';
import { resolveStellarNetwork } from '@/lib/explorer';
import { colors, radii } from '@/lib/theme';

const CURRENCY_STORE_KEY = 'stellar_alerts_display_currency';

export default function SettingsTabScreen() {
  const { api, user, personalWorkspace, isDemoMode, signOut, refreshProfile } = useAuth();
  const router = useRouter();
  const activeNetwork = resolveStellarNetwork(process.env.EXPO_PUBLIC_STELLAR_NETWORK);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [emailEnabled, setEmailEnabled] = useState(user?.notifyPrefs?.emailEnabled ?? true);
  const [currency, setCurrency] = useState<DisplayCurrency>('XLM');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [telegramLink, setTelegramLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const stored = await SecureStore.getItemAsync(CURRENCY_STORE_KEY);
        if (stored && isSupportedCurrency(stored)) {
          setCurrency(stored);
        }
      } catch {
        // fallback to XLM
      }
    })();
  }, []);

  const handleSelectCurrency = async (next: DisplayCurrency) => {
    setCurrency(next);
    try {
      await SecureStore.setItemAsync(CURRENCY_STORE_KEY, next);
      setStatusMessage(`Display currency set to ${next}.`);
    } catch {
      // ignore storage errors on unsupported platforms
    }
  };

  const handleSaveProfile = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      await api.updateProfile({ displayName: displayName.trim() || null });
      await refreshProfile();
      setStatusMessage('Profile saved.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setBusy(false);
    }
  };

  const handleConnectTelegram = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const sync = await api.createTelegramSyncCode();
      setTelegramLink(sync.deepLink);
      await Linking.openURL(sync.deepLink);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not create Telegram link.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleEmail = async (value: boolean) => {
    setEmailEnabled(value);
    try {
      await api.updateNotificationPreferences({ emailEnabled: value });
    } catch {
      setEmailEnabled(!value);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/signin');
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Personal Profile</Text>
        <Text style={styles.meta}>
          {personalWorkspace?.name ?? 'Personal Workspace'} · {user?.email ?? ''}
        </Text>
        <TextInput
          value={displayName}
          onChangeText={setDisplayName}
          placeholder="Your display name"
          placeholderTextColor={colors.textMuted}
          style={styles.input}
        />
        <Pressable onPress={handleSaveProfile} disabled={busy} style={styles.primaryBtn}>
          <Text style={styles.primaryBtnText}>Save Profile</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Instant Alerts</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Email Payment Receipts</Text>
            <Text style={styles.rowSub}>Receive formatted receipts on incoming payments</Text>
          </View>
          <Switch
            value={emailEnabled}
            onValueChange={handleToggleEmail}
            trackColor={{ false: '#334155', true: colors.cyan }}
          />
        </View>

        <Pressable onPress={handleConnectTelegram} disabled={busy} style={styles.telegramBtn}>
          <Text style={styles.telegramBtnText}>1-Click Connect Telegram Bot</Text>
        </Pressable>
        {telegramLink ? (
          <Text style={styles.meta}>Opened Telegram connect link ({telegramLink})</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Display Currency</Text>
        <Text style={styles.meta}>
          Choose how summary totals are formatted across your Personal workspace.
        </Text>
        <View style={styles.currencyRow}>
          {SUPPORTED_CURRENCIES.map((code) => {
            const active = currency === code;
            return (
              <Pressable
                key={code}
                onPress={() => handleSelectCurrency(code)}
                style={[styles.currencyChip, active && styles.currencyChipActive]}
              >
                <Text
                  style={[
                    styles.currencyChipText,
                    active && styles.currencyChipTextActive,
                  ]}
                >
                  {code}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {statusMessage ? <Text style={styles.status}>{statusMessage}</Text> : null}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Environment</Text>
        <View style={styles.envRow}>
          <Text style={styles.meta}>Data Source</Text>
          <Text style={isDemoMode ? styles.envDemo : styles.envLive}>
            {isDemoMode ? 'Demo Mode (In-Memory)' : 'Live Stellar Alerts API'}
          </Text>
        </View>
        <View style={styles.envRow}>
          <Text style={styles.meta}>Stellar Network</Text>
          <Text style={styles.envValue}>
            {activeNetwork === 'public' ? 'Public Mainnet' : 'Testnet'}
          </Text>
        </View>
        <View style={styles.envRow}>
          <Text style={styles.meta}>Workspace ID</Text>
          <Text style={styles.envValue}>{personalWorkspace?.id ?? 'personal'}</Text>
        </View>
      </View>

      <Pressable onPress={handleSignOut} style={styles.signOutBtn}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 16 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 12,
  },
  cardTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.textSecondary, fontSize: 12 },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: colors.textPrimary,
    fontSize: 14,
  },
  primaryBtn: {
    backgroundColor: colors.blue,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  rowSub: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  telegramBtn: {
    backgroundColor: 'rgba(6,182,212,0.14)',
    borderWidth: 1,
    borderColor: colors.borderActive,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  telegramBtnText: { color: colors.cyan, fontWeight: '700', fontSize: 14 },
  currencyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  currencyChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  currencyChipActive: {
    backgroundColor: 'rgba(6,182,212,0.16)',
    borderColor: colors.borderActive,
  },
  currencyChipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  currencyChipTextActive: { color: colors.cyan },
  status: { color: colors.emerald, fontSize: 13, textAlign: 'center' },
  envRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  envValue: { color: colors.textPrimary, fontSize: 12, fontWeight: '600' },
  envDemo: { color: colors.cyan, fontSize: 12, fontWeight: '700' },
  envLive: { color: colors.emerald, fontSize: 12, fontWeight: '700' },
  signOutBtn: {
    backgroundColor: colors.dangerBg,
    borderRadius: radii.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  signOutText: { color: colors.danger, fontWeight: '700', fontSize: 14 },
});
