import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { computeAssetBreakdown } from '@/lib/analytics';
import { serializePaymentsToCsv } from '@/lib/csv';
import { formatAssetAmount, formatRelativeTime } from '@/lib/format';
import { parsePaymentMemo } from '@/lib/memo';
import {
  countPaymentsByAsset,
  filterPayments,
  type AssetFilter,
} from '@/lib/paymentFilter';
import { truncateAddress } from '@/lib/strkey';
import { colors, radii } from '@/lib/theme';
import type { Payment, PaymentSummary, Wallet } from '@/types/api';

const ASSET_FILTERS: AssetFilter[] = ['ALL', 'XLM', 'USDC', 'OTHER'];

export default function PaymentsTabScreen() {
  const { api } = useAuth();
  const router = useRouter();

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState<PaymentSummary>({ totalPayments: 0, totalVolumeXLM: 0 });
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [assetFilter, setAssetFilter] = useState<AssetFilter>('ALL');

  const assetCounts = useMemo(() => countPaymentsByAsset(payments), [payments]);
  const assetBreakdown = useMemo(() => computeAssetBreakdown(payments), [payments]);
  const filteredPayments = useMemo(
    () => filterPayments(payments, { query: searchQuery, asset: assetFilter }),
    [payments, searchQuery, assetFilter],
  );
  const hasActiveFilters = searchQuery.trim().length > 0 || assetFilter !== 'ALL';

  const handleExportCsv = async () => {
    if (filteredPayments.length === 0) return;
    const csv = serializePaymentsToCsv(filteredPayments);
    await Share.share({
      title: 'stellar-payments.csv',
      message: csv,
    });
  };

  const loadData = useCallback(async () => {
    setRefreshing(true);
    try {
      const [walletList, paymentList, paymentSummary] = await Promise.all([
        api.listWallets(),
        api.listPayments(30),
        api.getPaymentSummary(),
      ]);
      setWallets(walletList);
      setPayments(paymentList);
      setSummary(paymentSummary);
    } catch {
      // Keep last known state on transient network error
    } finally {
      setRefreshing(false);
    }
  }, [api]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={filteredPayments}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadData} tintColor={colors.cyan} />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Total Received</Text>
              <Text style={styles.statValue}>
                {formatAssetAmount(summary.totalVolumeXLM, 'XLM')}
              </Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Payments</Text>
              <Text style={styles.statValue}>{summary.totalPayments}</Text>
            </View>
          </View>

          {assetBreakdown.length > 0 ? (
            <View style={styles.breakdownRow}>
              {assetBreakdown.map((bucket) => (
                <View key={bucket.asset} style={styles.breakdownPill}>
                  <Text style={styles.breakdownAmount}>
                    {formatAssetAmount(bucket.totalAmount, bucket.asset)}
                  </Text>
                  <Text style={styles.breakdownCount}>{bucket.count} tx</Text>
                </View>
              ))}
            </View>
          ) : null}

          {wallets.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Watch your first Stellar wallet</Text>
              <Text style={styles.emptyBody}>
                Add any public Stellar key (G...) to receive instant alerts and track incoming freelance payments.
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/wallets')}
                style={styles.ctaBtn}
              >
                <Text style={styles.ctaBtnText}>+ Add Watch-Only Wallet</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.filterSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Recent Payments</Text>
                {filteredPayments.length > 0 ? (
                  <Pressable onPress={handleExportCsv} style={styles.exportBtn}>
                    <Text style={styles.exportBtnText}>Export CSV</Text>
                  </Pressable>
                ) : null}
              </View>
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search memo, sender, or tx hash…"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.searchInput}
              />
              <View style={styles.chipRow}>
                {ASSET_FILTERS.map((chip) => {
                  const active = assetFilter === chip;
                  return (
                    <Pressable
                      key={chip}
                      onPress={() => setAssetFilter(chip)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {chip} ({assetCounts[chip]})
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        wallets.length > 0 ? (
          <View style={styles.emptyList}>
            <Text style={styles.emptyBody}>
              {hasActiveFilters
                ? 'No payments match your current search or asset filter.'
                : 'No incoming payments recorded yet. Pull down to refresh.'}
            </Text>
            {hasActiveFilters ? (
              <Pressable
                onPress={() => {
                  setSearchQuery('');
                  setAssetFilter('ALL');
                }}
                style={styles.clearBtn}
              >
                <Text style={styles.clearBtnText}>Clear Filters</Text>
              </Pressable>
            ) : null}
          </View>
        ) : undefined
      }
      renderItem={({ item }) => {
        const parsedMemo = parsePaymentMemo(item.memo);
        return (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/payment/[id]',
                params: {
                  id: item.id,
                  txHash: item.txHash,
                  fromAddress: item.fromAddress,
                  amount: String(item.amount),
                  asset: item.asset,
                  memo: item.memo ?? '',
                  receivedAt: item.receivedAt,
                },
              })
            }
            style={styles.paymentRow}
          >
            <View style={styles.paymentLeft}>
              <View style={styles.amountRow}>
                <Text style={styles.paymentAmount}>
                  +{formatAssetAmount(item.amount, item.asset)}
                </Text>
                {parsedMemo.badgeLabel ? (
                  <View style={styles.memoBadge}>
                    <Text style={styles.memoBadgeText}>{parsedMemo.badgeLabel}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.paymentSender}>
                From {truncateAddress(item.fromAddress)}
              </Text>
              {parsedMemo.cleanMemo ? (
                <Text style={styles.paymentMemo}>Memo: {parsedMemo.cleanMemo}</Text>
              ) : null}
            </View>
            <Text style={styles.paymentTime}>{formatRelativeTime(item.receivedAt)}</Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 12 },
  header: { gap: 16, marginBottom: 4 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  statLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  statValue: { color: colors.textPrimary, fontSize: 20, fontWeight: '800' },
  breakdownRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  breakdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  breakdownAmount: { color: colors.textPrimary, fontSize: 12, fontWeight: '700' },
  breakdownCount: { color: colors.textMuted, fontSize: 11 },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderActive,
    padding: 20,
    gap: 10,
  },
  emptyTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '800' },
  emptyBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  ctaBtn: {
    marginTop: 6,
    backgroundColor: colors.blue,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  ctaBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  sectionTitle: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  exportBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderActive,
    backgroundColor: 'rgba(6,182,212,0.1)',
  },
  exportBtnText: { color: colors.cyan, fontSize: 11, fontWeight: '700' },
  filterSection: { gap: 10 },
  searchInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontSize: 14,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: 'rgba(6,182,212,0.16)',
    borderColor: colors.borderActive,
  },
  chipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  chipTextActive: { color: colors.cyan },
  emptyList: { paddingVertical: 24, alignItems: 'center', gap: 10 },
  clearBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderActive,
  },
  clearBtnText: { color: colors.cyan, fontSize: 12, fontWeight: '700' },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  paymentLeft: { gap: 3, flex: 1, paddingRight: 8 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  paymentAmount: { color: colors.emerald, fontSize: 16, fontWeight: '700' },
  memoBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(6,182,212,0.14)',
    borderWidth: 1,
    borderColor: colors.borderActive,
  },
  memoBadgeText: { color: colors.cyan, fontSize: 10, fontWeight: '700' },
  paymentSender: { color: colors.textSecondary, fontSize: 12 },
  paymentMemo: { color: colors.textMuted, fontSize: 11 },
  paymentTime: { color: colors.textMuted, fontSize: 12 },
});
