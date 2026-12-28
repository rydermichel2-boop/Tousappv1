import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BadgeCheck, Search, Star, X } from 'lucide-react-native';
import { APP_DOMAIN } from '../api';
import { ThemeColors } from '../theme';
import { Business, Product, formatARS, normalizeText } from '../types';

interface SearchScreenProps {
  theme: ThemeColors;
  businesses: Business[];
  onOrderProduct: (business: Business, product: Product) => void;
}

const RUBROS = ['Todos', 'Cafetería', 'Indumentaria', 'Barbería', 'Panadería', 'Servicios'];

export function SearchScreen({ theme, businesses, onOrderProduct }: SearchScreenProps) {
  const [query, setQuery] = useState('');
  const [rubro, setRubro] = useState('Todos');
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [activePhoto, setActivePhoto] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    const q = normalizeText(query);
    return businesses.filter((b) => {
      if (rubro !== 'Todos' && !normalizeText(b.rubro).includes(normalizeText(rubro))) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeText(
        `${b.name} ${b.rubro} ${b.neighborhood} ${b.slug} ${b.products.map((p) => p.name).join(' ')}`,
      );
      return haystack.includes(q);
    });
  }, [businesses, query, rubro]);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <Text style={[styles.headerTitle, { color: theme.text }]}>Buscar</Text>

      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Search size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscá comercios, productos o barrio..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {RUBROS.map((r) => {
          const active = rubro === r;
          return (
            <TouchableOpacity
              key={r}
              onPress={() => setRubro(r)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFF' : theme.text }}>
                {r}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => setSelectedBusiness(item)}
            style={[
              styles.bizCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <View style={styles.nameRow}>
                <Text style={[styles.bizName, { color: theme.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                {item.verified && <BadgeCheck size={16} color={theme.primary} />}
              </View>
              <View style={styles.ratingRow}>
                <Star size={13} color="#F59E0B" fill="#F59E0B" />
                <Text style={[styles.ratingText, { color: theme.text }]}>
                  {item.rating.toFixed(1)}
                </Text>
              </View>
            </View>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
              {item.rubro} · {item.neighborhood} · {item.distanceKm.toFixed(1)} km
            </Text>
            <Text style={{ fontSize: 12, color: theme.primary, marginTop: 6, fontWeight: '600' }}>
              {APP_DOMAIN}/{item.slug}
            </Text>
          </TouchableOpacity>
        )}
      />

      <Modal
        visible={!!selectedBusiness}
        animationType="slide"
        onRequestClose={() => setSelectedBusiness(null)}
      >
        {selectedBusiness && (
          <View style={[styles.modalSafe, { backgroundColor: theme.bg }]}>
            <View
              style={[
                styles.modalHeader,
                { backgroundColor: theme.surface, borderBottomColor: theme.border },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {selectedBusiness.name}
                </Text>
                <Text style={{ fontSize: 12, color: theme.primary }}>
                  {APP_DOMAIN}/{selectedBusiness.slug}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedBusiness(null)}
                style={styles.closeBtn}
              >
                <X size={22} color={theme.text} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalBody}>
              <Text style={{ fontSize: 13, color: theme.textMuted, lineHeight: 20 }}>
                {selectedBusiness.description}
              </Text>

              <Text style={[styles.sectionTitle, { color: theme.text }]}>Catálogo</Text>

              {selectedBusiness.products.length === 0 ? (
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                  Este comercio todavía no cargó productos.
                </Text>
              ) : (
                selectedBusiness.products.map((prod) => {
                  const gallery =
                    prod.images && prod.images.length > 0
                      ? prod.images
                      : prod.image
                        ? [prod.image]
                        : [];
                  const idx = Math.min(
                    activePhoto[prod.id] ?? 0,
                    Math.max(0, gallery.length - 1),
                  );
                  return (
                    <View
                      key={prod.id}
                      style={[
                        styles.prodCard,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}
                    >
                      {gallery.length > 0 && (
                        <View style={styles.galleryWrap}>
                          <Image
                            source={{ uri: gallery[idx] }}
                            style={styles.prodImage}
                            resizeMode="cover"
                          />
                          {gallery.length > 1 && (
                            <ScrollView
                              horizontal
                              showsHorizontalScrollIndicator={false}
                              contentContainerStyle={styles.thumbRow}
                            >
                              {gallery.map((uri, i) => (
                                <TouchableOpacity
                                  key={`${prod.id}-${i}`}
                                  onPress={() =>
                                    setActivePhoto((prev) => ({ ...prev, [prod.id]: i }))
                                  }
                                >
                                  <Image
                                    source={{ uri }}
                                    style={[
                                      styles.thumb,
                                      {
                                        borderColor:
                                          i === idx ? theme.primary : 'transparent',
                                      },
                                    ]}
                                  />
                                </TouchableOpacity>
                              ))}
                            </ScrollView>
                          )}
                        </View>
                      )}

                      <Text style={[styles.prodName, { color: theme.text }]}>{prod.name}</Text>
                      <Text style={{ fontSize: 12, color: theme.textMuted }}>
                        {prod.category} · Stock {prod.stock}
                      </Text>
                      <Text style={{ fontSize: 13, color: theme.textMuted, marginTop: 4 }}>
                        {prod.description}
                      </Text>

                      <View style={[styles.rowBetween, { marginTop: 10 }]}>
                        <Text style={[styles.price, { color: theme.text }]}>
                          {formatARS(prod.price)}
                        </Text>
                        <TouchableOpacity
                          onPress={() => {
                            onOrderProduct(selectedBusiness, prod);
                            setSelectedBusiness(null);
                          }}
                          style={[styles.orderBtn, { backgroundColor: theme.cta }]}
                        >
                          <Text style={styles.orderBtnText}>Pedir</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerTitle: { fontSize: 24, fontWeight: '800', paddingHorizontal: 16, paddingTop: 14 },
  searchWrap: { paddingHorizontal: 16, paddingTop: 10 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chips: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 10 },
  bizCard: { borderRadius: 18, borderWidth: 1, padding: 14 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  bizName: { fontSize: 16, fontWeight: '700' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12, fontWeight: '700' },
  modalSafe: { flex: 1, paddingTop: 44 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 19, fontWeight: '800' },
  closeBtn: { padding: 6 },
  modalBody: { padding: 16, gap: 14, paddingBottom: 40 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 6 },
  prodCard: { borderRadius: 18, borderWidth: 1, padding: 14 },
  galleryWrap: { marginBottom: 10, gap: 8 },
  prodImage: { width: '100%', height: 190, borderRadius: 14 },
  thumbRow: { gap: 8 },
  thumb: { width: 48, height: 48, borderRadius: 10, borderWidth: 2 },
  prodName: { fontSize: 15, fontWeight: '700' },
  price: { fontSize: 16, fontWeight: '800' },
  orderBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  orderBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
