import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  CheckCircle2,
  ImagePlus,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
} from 'lucide-react-native';
import { APP_DOMAIN } from '../api';
import { PhoneVerifyModal } from '../components/PhoneVerifyModal';
import { ThemeColors } from '../theme';
import { Business, Product, UserSession } from '../types';

interface SettingsScreenProps {
  theme: ThemeColors;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  user: UserSession;
  myBusiness: Business;
  onAddProduct: (product: Omit<Product, 'id' | 'businessId'>) => void;
  onBulkImportProducts: (rows: Omit<Product, 'id' | 'businessId'>[]) => void;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onUserUpdated: (updated: UserSession) => void;
  onLogoutAll: () => void;
  onSignOut: () => void;
}

const MAX_PHOTOS = 8;

export function SettingsScreen({
  theme,
  darkMode,
  onToggleDarkMode,
  user,
  myBusiness,
  onAddProduct,
  onBulkImportProducts,
  onChangePassword,
  onUserUpdated,
  onLogoutAll,
  onSignOut,
}: SettingsScreenProps) {
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('General');
  const [prodPrice, setProdPrice] = useState('12000');
  const [prodStock, setProdStock] = useState('10');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [showPhoneModal, setShowPhoneModal] = useState(false);

  const pickMultiplePhotos = async () => {
    const remaining = Math.max(0, MAX_PHOTOS - prodImages.length);
    if (remaining === 0) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permiso necesario', 'Habilitá el acceso a tu galería para subir fotos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.72,
      base64: true,
    });

    if (result.canceled) return;

    const added = result.assets
      .filter((a) => !!a.base64)
      .map((a) => `data:image/jpeg;base64,${a.base64}`);

    setProdImages((prev) => [...prev, ...added].slice(0, MAX_PHOTOS));
  };

  const handleSaveProduct = () => {
    if (!prodName.trim()) {
      Alert.alert('Falta el nombre', 'Escribí el nombre del producto.');
      return;
    }
    onAddProduct({
      name: prodName.trim(),
      category: prodCategory.trim() || 'General',
      description: prodDesc.trim() || 'Disponible para pedir o consultar.',
      price: Math.max(0, Number(prodPrice) || 0),
      stock: Math.max(0, Number(prodStock) || 0),
      image: prodImages[0],
      images: prodImages.length > 0 ? prodImages : undefined,
    });
    setProdName('');
    setProdDesc('');
    setProdImages([]);
    Alert.alert('Listo', 'Producto agregado a tu catálogo.');
  };

  const handleBulkImport = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed: Omit<Product, 'id' | 'businessId'>[] = [];
    for (const line of lines) {
      const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
      const [name, desc, priceStr, stockStr, cat] = line.split(sep).map((s) => s.trim());
      if (!name || name.toLowerCase() === 'nombre') continue;
      parsed.push({
        name,
        description: desc || 'Cargado por carga masiva.',
        price: Math.max(0, Number((priceStr || '0').replace(/\D/g, '')) || 0),
        stock: Math.max(0, Number((stockStr || '10').replace(/\D/g, '')) || 0),
        category: cat || 'General',
      });
    }
    if (parsed.length === 0) {
      Alert.alert('Sin filas válidas', 'Revisá el formato: Nombre, Descripción, Precio, Stock, Categoría.');
      return;
    }
    onBulkImportProducts(parsed);
    setBulkText('');
    setShowBulk(false);
    Alert.alert('Carga masiva lista', `Se agregaron ${parsed.length} producto(s).`);
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.headerTitle, { color: theme.text }]}>Ajustes</Text>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.name, { color: theme.text }]}>{user.name}</Text>
        <Text style={{ fontSize: 12, color: theme.textMuted }}>
          {user.accountType} · {user.phone} · {user.email}
        </Text>
        <Text style={{ fontSize: 12, color: theme.primary, fontWeight: '700', marginTop: 6 }}>
          {APP_DOMAIN}/{myBusiness.slug}
        </Text>

        <View style={[styles.phoneStatusRow, { borderTopColor: theme.border }]}>
          <View style={styles.phoneStatusInfo}>
            {user.phoneVerified ? (
              <CheckCircle2 size={16} color={theme.success} />
            ) : (
              <Smartphone size={16} color={theme.warning} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.text }}>
                {user.phoneVerified
                  ? 'Teléfono verificado por SMS'
                  : 'Teléfono pendiente de verificación'}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textMuted }}>{user.phone}</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => setShowPhoneModal(true)}
            style={[styles.secondaryBtn, { backgroundColor: theme.primarySoft }]}
          >
            <Text style={{ color: theme.primary, fontSize: 12, fontWeight: '700' }}>
              {user.phoneVerified ? 'Cambiar' : 'Verificar'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.switchRow, { borderTopColor: theme.border }]}>
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: '600' }}>Modo oscuro</Text>
          <Switch value={darkMode} onValueChange={onToggleDarkMode} />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Cargar producto</Text>
          <TouchableOpacity
            onPress={() => setShowBulk((v) => !v)}
            style={[styles.secondaryBtn, { backgroundColor: theme.primarySoft }]}
          >
            <Upload size={14} color={theme.primary} />
            <Text style={{ color: theme.primary, fontSize: 12, fontWeight: '700' }}>
              Carga masiva
            </Text>
          </TouchableOpacity>
        </View>

        {showBulk && (
          <View style={styles.bulkBox}>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>
              Pegá filas (Nombre, Descripción, Precio, Stock, Categoría):
            </Text>
            <TextInput
              multiline
              numberOfLines={4}
              value={bulkText}
              onChangeText={setBulkText}
              placeholder={'Buzo Negro, Algodón, 38900, 12, Indumentaria\nCafé 250g, Colombia, 16500, 20, Café'}
              placeholderTextColor={theme.textMuted}
              style={[inputStyle, { minHeight: 90, textAlignVertical: 'top' }]}
            />
            <TouchableOpacity
              onPress={handleBulkImport}
              style={[styles.cta, { backgroundColor: theme.primary }]}
            >
              <Text style={styles.ctaText}>Importar productos</Text>
            </TouchableOpacity>
          </View>
        )}

        <TextInput
          style={inputStyle}
          value={prodName}
          onChangeText={setProdName}
          placeholder="Nombre del producto *"
          placeholderTextColor={theme.textMuted}
        />
        <TextInput
          style={inputStyle}
          value={prodCategory}
          onChangeText={setProdCategory}
          placeholder="Categoría"
          placeholderTextColor={theme.textMuted}
        />
        <TextInput
          style={inputStyle}
          value={prodDesc}
          onChangeText={setProdDesc}
          placeholder="Descripción breve"
          placeholderTextColor={theme.textMuted}
        />
        <View style={styles.rowGap}>
          <TextInput
            style={[inputStyle, styles.flex]}
            value={prodPrice}
            onChangeText={setProdPrice}
            keyboardType="numeric"
            placeholder="Precio ARS"
            placeholderTextColor={theme.textMuted}
          />
          <TextInput
            style={[inputStyle, styles.flex]}
            value={prodStock}
            onChangeText={setProdStock}
            keyboardType="numeric"
            placeholder="Stock"
            placeholderTextColor={theme.textMuted}
          />
        </View>

        <TouchableOpacity
          onPress={pickMultiplePhotos}
          style={[styles.photoBtn, { borderColor: theme.border, backgroundColor: theme.surfaceAlt }]}
        >
          <ImagePlus size={18} color={theme.primary} />
          <Text style={{ color: theme.text, fontWeight: '600', fontSize: 13 }}>
            Elegir varias fotos ({prodImages.length}/{MAX_PHOTOS})
          </Text>
        </TouchableOpacity>

        {prodImages.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
            {prodImages.map((uri, i) => (
              <View key={`${i}-${uri.slice(-12)}`} style={styles.thumbWrap}>
                <Image source={{ uri }} style={styles.thumb} />
                <TouchableOpacity
                  onPress={() => setProdImages((prev) => prev.filter((_, idx) => idx !== i))}
                  style={styles.removeBadge}
                >
                  <X size={12} color="#FFFFFF" />
                </TouchableOpacity>
                {i === 0 && (
                  <View style={[styles.coverBadge, { backgroundColor: theme.primary }]}>
                    <Text style={styles.coverText}>Portada</Text>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        )}

        <TouchableOpacity
          onPress={handleSaveProduct}
          style={[styles.cta, { backgroundColor: theme.cta }]}
        >
          <Plus size={16} color="#FFFFFF" />
          <Text style={styles.ctaText}>Guardar producto</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={17} color={theme.primary} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Seguridad de la cuenta</Text>
          </View>
        </View>
        <Text style={{ fontSize: 12, color: theme.textMuted }}>
          Tu sesión se guarda cifrada con Expo SecureStore y podés revocar todos los dispositivos.
        </Text>

        <TextInput
          style={inputStyle}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          autoCapitalize="none"
          placeholder="Contraseña actual"
          placeholderTextColor={theme.textMuted}
        />
        <TextInput
          style={inputStyle}
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          autoCapitalize="none"
          placeholder="Nueva contraseña (mín. 8 caracteres)"
          placeholderTextColor={theme.textMuted}
        />
        <TextInput
          style={inputStyle}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoCapitalize="none"
          placeholder="Confirmar nueva contraseña"
          placeholderTextColor={theme.textMuted}
        />

        <TouchableOpacity
          disabled={savingPassword}
          onPress={async () => {
            if (newPassword.length < 8) {
              Alert.alert('Contraseña corta', 'Elegí al menos 8 caracteres.');
              return;
            }
            if (newPassword !== confirmPassword) {
              Alert.alert('No coinciden', 'Revisá que las contraseñas nuevas sean iguales.');
              return;
            }
            setSavingPassword(true);
            const res = await onChangePassword(currentPassword, newPassword);
            setSavingPassword(false);
            if (!res.ok) {
              Alert.alert('Error', res.error || 'No se pudo cambiar la contraseña.');
              return;
            }
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            Alert.alert('Listo', 'Contraseña actualizada. Se cerraron tus otras sesiones.');
          }}
          style={[styles.cta, { backgroundColor: theme.primary }]}
        >
          <Lock size={15} color="#FFFFFF" />
          <Text style={styles.ctaText}>
            {savingPassword ? 'Guardando...' : 'Actualizar contraseña'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onLogoutAll}
          style={[styles.signOutBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
        >
          <LogOut size={15} color={theme.danger} />
          <Text style={{ color: theme.danger, fontWeight: '700', fontSize: 13 }}>
            Cerrar sesión en todos los dispositivos
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={onSignOut}
        style={[styles.signOutBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <LogOut size={16} color={theme.danger} />
        <Text style={{ color: theme.danger, fontWeight: '700', fontSize: 14 }}>Cerrar sesión</Text>
      </TouchableOpacity>

      <PhoneVerifyModal
        visible={showPhoneModal}
        theme={theme}
        initialPhone={user.phone}
        onClose={() => setShowPhoneModal(false)}
        onVerified={(updated) => {
          onUserUpdated(updated);
          Alert.alert('Teléfono verificado', 'Tu número quedó verificado por SMS.');
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  headerTitle: { fontSize: 24, fontWeight: '800' },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 10 },
  name: { fontSize: 18, fontWeight: '800' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  phoneStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  phoneStatusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rowGap: { flexDirection: 'row', gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  bulkBox: { gap: 8, paddingVertical: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 12,
  },
  thumbRow: { gap: 8, paddingVertical: 4 },
  thumbWrap: { position: 'relative' },
  thumb: { width: 72, height: 72, borderRadius: 12 },
  removeBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  coverText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 4,
  },
  ctaText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
  },
});
