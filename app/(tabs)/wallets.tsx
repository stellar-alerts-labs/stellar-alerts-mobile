import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { WalletSkeleton } from '@/components/WalletSkeleton';
import { useAuth } from '@/context/AuthContext';
import { formatRelativeTime } from '@/lib/format';
import { buildSep0007PayUri, parseSep0007OrAddress } from '@/lib/sep0007';
import { truncateAddress } from '@/lib/strkey';
import { colors, radii } from '@/lib/theme';
import type { Wallet, WalletIngestionStatus } from '@/types/api';

export default function WalletsTabScreen() {
  const { api } = useAuth();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [ingestionByWallet, setIngestionByWallet] = useState<Record<string, WalletIngestionStatus>>({});
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [publicKey, setPublicKey] = useState('');
  const [label, setLabel] = useState('');
  const [editingWalletId, setEditingWalletId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [savingRename, setSavingRename] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadWallets = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const list = await api.listWallets();
      setWallets(list);

      const statusEntries = await Promise.all(
        list.map(async (w) => {
          try {
            const st = await api.getWalletIngestionStatus(w.id);
            return [w.id, st] as const;
          } catch {
            return null;
          }
        }),
      );
      const nextMap: Record<string, WalletIngestionStatus> = {};
      for (const entry of statusEntries) {
        if (entry) nextMap[entry[0]] = entry[1];
      }
      setIngestionByWallet(nextMap);
    } catch {
      // ignore transient error
    } finally {
      setLoadingInitial(false);
      setRefreshing(false);
    }
  }, [api]);

  useEffect(() => {
    void loadWallets();
  }, [loadWallets]);

  const handleAdd = async () => {
    const parsed = parseSep0007OrAddress(publicKey);
    if (!parsed.ok || !parsed.request) {
      setError(parsed.error ?? 'Enter a valid 56-character Stellar public key starting with G.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const resolvedLabel = label.trim() || parsed.request.memo || undefined;
      await api.addWallet(parsed.request.destination, resolvedLabel);
      setPublicKey('');
      setLabel('');
      await loadWallets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add wallet.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareAddress = async (wallet: Wallet) => {
    await Share.share({
      title: wallet.label || 'Stellar Public Key',
      message: wallet.publicKey,
    });
  };

  const handleSharePaymentRequest = async (wallet: Wallet) => {
    const uri = buildSep0007PayUri({
      destination: wallet.publicKey,
      memo: wallet.label || undefined,
    });
    await Share.share({
      title: 'Stellar Payment Request (SEP-0007)',
      message: `Pay ${wallet.label || 'my Stellar wallet'}:\n${uri}`,
    });
  };

  const handleSaveRename = async (walletId: string) => {
    if (!editingLabel.trim() || savingRename) return;
    setSavingRename(true);
    try {
      await api.updateWalletLabel(walletId, editingLabel);
      setEditingWalletId(null);
      setEditingLabel('');
      await loadWallets();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename wallet.');
    } finally {
      setSavingRename(false);
    }
  };

  const handleDelete = (wallet: Wallet) => {
    Alert.alert(
      'Remove Wallet',
      `Stop watching ${wallet.label || truncateAddress(wallet.publicKey)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await api.deleteWallet(wallet.id);
            await loadWallets();
          },
        },
      ],
    );
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={wallets}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadWallets(true)}
          tintColor={colors.cyan}
        />
      }
      ListEmptyComponent={loadingInitial ? <WalletSkeleton count={2} /> : undefined}
      ListHeaderComponent={
        <View style={styles.formCard}>
          <Text style={styles.heading}>Add Watch-Only Wallet</Text>
          <Text style={styles.hint}>
            Paste a public key (G...) or SEP-0007 web+stellar:pay URI. Secret seeds (S...) are blocked.
          </Text>

          <TextInput
            value={publicKey}
            onChangeText={setPublicKey}
            placeholder="G... (56 characters)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            style={styles.input}
          />

          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder="Nickname (optional, e.g. Client Invoices)"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={handleAdd}
            disabled={submitting || !publicKey.trim()}
            style={[styles.primaryBtn, (submitting || !publicKey.trim()) && styles.disabled]}
          >
            <Text style={styles.primaryBtnText}>
              {submitting ? 'Adding…' : 'Watch Address'}
            </Text>
          </Pressable>
        </View>
      }
      renderItem={({ item }) => {
        const isEditing = editingWalletId === item.id;
        return (
          <View style={styles.walletRow}>
            <View style={{ flex: 1, gap: 4 }}>
              {isEditing ? (
                <View style={styles.renameRow}>
                  <TextInput
                    value={editingLabel}
                    onChangeText={setEditingLabel}
                    placeholder="Wallet nickname"
                    placeholderTextColor={colors.textMuted}
                    style={styles.renameInput}
                    autoFocus
                  />
                  <Pressable
                    onPress={() => handleSaveRename(item.id)}
                    disabled={savingRename}
                    style={styles.saveBtn}
                  >
                    <Text style={styles.saveBtnText}>Save</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setEditingWalletId(null);
                      setEditingLabel('');
                    }}
                    style={styles.actionBtn}
                  >
                    <Text style={styles.actionBtnText}>Cancel</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.walletTitleRow}>
                  <Text style={styles.walletLabel}>{item.label || 'Watched Wallet'}</Text>
                  {ingestionByWallet[item.id] ? (
                    <View
                      style={[
                        styles.statusPill,
                        ingestionByWallet[item.id].status === 'synced'
                          ? styles.statusSynced
                          : styles.statusPending,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusPillText,
                          ingestionByWallet[item.id].status === 'synced'
                            ? styles.statusSyncedText
                            : styles.statusPendingText,
                        ]}
                      >
                        {ingestionByWallet[item.id].status === 'synced'
                          ? ingestionByWallet[item.id].lastSyncedAt
                            ? `Synced · ${formatRelativeTime(ingestionByWallet[item.id].lastSyncedAt!)}`
                            : 'Synced'
                          : 'Syncing'}
                      </Text>
                    </View>
                  ) : null}
                </View>
              )}
              <Text selectable style={styles.walletKey}>
                {truncateAddress(item.publicKey, 8, 6)}
              </Text>
              <View style={styles.actionsRow}>
                <Pressable onPress={() => handleSharePaymentRequest(item)} style={styles.requestBtn}>
                  <Text style={styles.requestBtnText}>Request Pay</Text>
                </Pressable>
                <Pressable onPress={() => handleShareAddress(item)} style={styles.actionBtn}>
                  <Text style={styles.actionBtnText}>Share Key</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setEditingWalletId(item.id);
                    setEditingLabel(item.label || '');
                  }}
                  style={styles.actionBtn}
                >
                  <Text style={styles.actionBtnText}>Rename</Text>
                </Pressable>
                <Pressable onPress={() => handleDelete(item)} style={styles.removeBtn}>
                  <Text style={styles.removeBtnText}>Remove</Text>
                </Pressable>
              </View>
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12 },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 10,
    marginBottom: 8,
  },
  heading: { color: colors.textPrimary, fontSize: 17, fontWeight: '700' },
  hint: { color: colors.textSecondary, fontSize: 12 },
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
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.5 },
  error: { color: colors.danger, fontSize: 12 },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  walletTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  walletLabel: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  statusSynced: { backgroundColor: colors.emeraldBg },
  statusPending: { backgroundColor: 'rgba(6,182,212,0.14)' },
  statusPillText: { fontSize: 10, fontWeight: '700' },
  statusSyncedText: { color: colors.emerald },
  statusPendingText: { color: colors.cyan },
  walletKey: { color: colors.cyan, fontSize: 12 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  requestBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.md,
    backgroundColor: 'rgba(6,182,212,0.14)',
    borderWidth: 1,
    borderColor: colors.borderActive,
  },
  requestBtnText: { color: colors.cyan, fontSize: 12, fontWeight: '700' },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionBtnText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  renameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  renameInput: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.borderActive,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: colors.textPrimary,
    fontSize: 13,
  },
  saveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.md,
    backgroundColor: colors.blue,
  },
  saveBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.md,
    backgroundColor: colors.dangerBg,
  },
  removeBtnText: { color: colors.danger, fontSize: 12, fontWeight: '700' },
});
