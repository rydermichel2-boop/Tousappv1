import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { ThemeColors } from '../theme';
import { ActivityItem, formatARS } from '../types';

interface ActivityScreenProps {
  theme: ThemeColors;
  activity: ActivityItem[];
}

export function ActivityScreen({ theme, activity }: ActivityScreenProps) {
  const totalAmount = activity.reduce((acc, item) => acc + (item.amount || 0), 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.headerTitle, { color: theme.text }]}>Actividad</Text>

      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.primary },
        ]}
      >
        <Text style={styles.summaryLabel}>Resumen de pedidos y turnos</Text>
        <Text style={styles.summaryValue}>{formatARS(totalAmount)}</Text>
        <Text style={styles.summarySub}>{activity.length} movimiento(s) registrados</Text>
      </View>

      <FlatList
        data={activity}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.textMuted }]}>
            Todavía no tenés pedidos ni turnos.
          </Text>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[styles.amount, { color: theme.text }]}>
                {formatARS(item.amount)}
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
              {item.businessName} · {item.createdAt}
            </Text>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 12, color: theme.textMuted, flex: 1, marginTop: 6 }}>
                {item.detail}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: theme.primary,
                  marginTop: 6,
                }}
              >
                {item.status}
              </Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerTitle: { fontSize: 24, fontWeight: '800', paddingHorizontal: 16, paddingTop: 14 },
  summaryCard: { margin: 16, borderRadius: 20, padding: 18, gap: 4 },
  summaryLabel: { color: '#EDE9FE', fontSize: 12, fontWeight: '600' },
  summaryValue: { color: '#FFFFFF', fontSize: 26, fontWeight: '800' },
  summarySub: { color: '#DDD6FE', fontSize: 12 },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  card: { borderRadius: 18, borderWidth: 1, padding: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  amount: { fontSize: 14, fontWeight: '800' },
  empty: { textAlign: 'center', marginTop: 32, fontSize: 14 },
});
