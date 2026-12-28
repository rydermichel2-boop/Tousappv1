import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react-native';
import { APP_DOMAIN, mobileApi, saveStoredToken } from '../api';
import { ThemeColors } from '../theme';
import { Business, UserSession, normalizeText, slugify } from '../types';

interface AuthScreenProps {
  theme: ThemeColors;
  businesses: Business[];
  onAuthenticated: (user: UserSession, createdBusiness?: Business) => void;
}

export function AuthScreen({ theme, businesses, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<'form' | 'claim'>('form');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [claimPassword, setClaimPassword] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+54 9 11 ');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [accountType, setAccountType] = useState<'Persona' | 'Comercio'>('Persona');
  const [businessName, setBusinessName] = useState('');
  const [rubro, setRubro] = useState('Servicios');
  const [city, setCity] = useState('CABA');
  const [neighborhood, setNeighborhood] = useState('');
  const [isNewBranch, setIsNewBranch] = useState(false);
  const [branchName, setBranchName] = useState('');
  const [slugInput, setSlugInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const computedSlug = useMemo(() => {
    const base = slugInput.trim()
      ? slugInput
      : isNewBranch && branchName.trim()
        ? `${businessName} ${branchName}`
        : businessName;
    return slugify(base);
  }, [slugInput, isNewBranch, branchName, businessName]);

  const slugTaken = useMemo(() => {
    if (!computedSlug) return false;
    return businesses.some((b) => b.slug.toLowerCase() === computedSlug.toLowerCase());
  }, [businesses, computedSlug]);

  const duplicateName = useMemo(() => {
    if (!businessName.trim()) return null;
    const norm = normalizeText(businessName);
    return businesses.find((b) => normalizeText(b.name) === norm) ?? null;
  }, [businesses, businessName]);

  const handleLogin = async () => {
    setError('');
    const raw = identifier.trim();
    if (!raw) {
      setError('Ingresá tu teléfono o correo electrónico.');
      return;
    }
    setLoading(true);
    if (!password) {
      const status = await mobileApi.accountStatus(raw);
      setLoading(false);
      if (status.ok && status.data.needsPasswordSetup) {
        setClaimPassword('');
        setClaimConfirm('');
        setStep('claim');
        return;
      }
      setError('Ingresá tu contraseña para continuar.');
      return;
    }
    const res = await mobileApi.login(raw, password);
    setLoading(false);
    if (res.status === 409 && res.data?.needsPasswordSetup) {
      setClaimPassword('');
      setClaimConfirm('');
      setStep('claim');
      return;
    }
    if (!res.ok) {
      setError(res.error || 'No se pudo iniciar sesión.');
      return;
    }
    await saveStoredToken(res.data.token);
    onAuthenticated(res.data.user);
  };

  const handleClaimPassword = async () => {
    setError('');
    if (claimPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (claimPassword !== claimConfirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    const res = await mobileApi.claimPassword(identifier.trim(), claimPassword);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'No se pudo configurar la contraseña.');
      return;
    }
    await saveStoredToken(res.data.token);
    onAuthenticated(res.data.user);
  };

  const handleRegister = async () => {
    setError('');
    if (name.trim().length < 2) {
      setError('Ingresá tu nombre completo.');
      return;
    }
    if (regPassword.length < 8) {
      setError('Elegí una contraseña segura de al menos 8 caracteres.');
      return;
    }
    if (regPassword !== regConfirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (accountType === 'Comercio') {
      if (!businessName.trim() || !neighborhood.trim()) {
        setError('Completá el nombre del comercio y el barrio.');
        return;
      }
      if (duplicateName && !isNewBranch) {
        setError(`Ya existe "${duplicateName.name}". Activá sucursal distinta para continuar.`);
        return;
      }
      if (computedSlug.length < 3 || slugTaken) {
        setError('Elegí un slug único de al menos 3 caracteres.');
        return;
      }
    }

    setLoading(true);
    const res = await mobileApi.register({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      password: regPassword,
      accountType,
      businessData:
        accountType === 'Comercio'
          ? {
              businessName: businessName.trim(),
              rubro: rubro.trim() || 'Servicios',
              city: city.trim() || 'CABA',
              neighborhood: neighborhood.trim(),
              isNewBranch,
              branchName: branchName.trim() || undefined,
              slug: computedSlug,
            }
          : undefined,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || 'No se pudo crear la cuenta.');
      return;
    }
    await saveStoredToken(res.data.token);
    onAuthenticated(res.data.user, res.data.business);
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={[styles.hero, { backgroundColor: theme.primary }]}>
            <Text style={styles.brand}>tousapp</Text>
            <Text style={styles.heroSub}>
              Mensajería, comercios locales, turnos y servicios en {APP_DOMAIN}
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={[styles.switcher, { backgroundColor: theme.surfaceAlt }]}>
              <TouchableOpacity
                onPress={() => {
                  setMode('login');
                  setError('');
                }}
                style={[
                  styles.switchBtn,
                  mode === 'login' && { backgroundColor: theme.surface },
                ]}
              >
                <Text
                  style={[
                    styles.switchText,
                    { color: mode === 'login' ? theme.text : theme.textMuted },
                  ]}
                >
                  Iniciar sesión
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setMode('register');
                  setError('');
                }}
                style={[
                  styles.switchBtn,
                  mode === 'register' && { backgroundColor: theme.surface },
                ]}
              >
                <Text
                  style={[
                    styles.switchText,
                    { color: mode === 'register' ? theme.text : theme.textMuted },
                  ]}
                >
                  Crear cuenta
                </Text>
              </TouchableOpacity>
            </View>

            {step === 'claim' ? (
              <View style={styles.form}>
                <Text style={[styles.claimTitle, { color: theme.text }]}>
                  Configurá tu contraseña
                </Text>
                <Text style={[styles.hint, { color: theme.textMuted }]}>
                  La cuenta ({identifier.trim()}) todavía no tenía contraseña. Definila por única vez para proteger tu acceso.
                </Text>

                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Nueva contraseña (mínimo 8 caracteres)
                </Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={[inputStyle, styles.passwordInput]}
                    value={claimPassword}
                    onChangeText={setClaimPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    placeholder="Elegí una contraseña segura"
                    placeholderTextColor={theme.textMuted}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eyeBtn}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={theme.textMuted} />
                    ) : (
                      <Eye size={18} color={theme.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>

                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Confirmar contraseña
                </Text>
                <TextInput
                  style={inputStyle}
                  value={claimConfirm}
                  onChangeText={setClaimConfirm}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  placeholder="Repetí la misma contraseña"
                  placeholderTextColor={theme.textMuted}
                />

                {error ? (
                  <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>
                ) : null}

                <View style={styles.claimActions}>
                  <TouchableOpacity
                    onPress={() => {
                      setStep('form');
                      setError('');
                    }}
                    style={[styles.backBtn, { backgroundColor: theme.surfaceAlt }]}
                  >
                    <Text style={{ color: theme.text, fontWeight: '600', fontSize: 13 }}>
                      Atrás
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={loading}
                    onPress={handleClaimPassword}
                    style={[styles.cta, styles.flex, { backgroundColor: theme.cta, marginTop: 0 }]}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.ctaText}>Guardar y entrar</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : mode === 'login' ? (
              <View style={styles.form}>
                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Teléfono o correo electrónico
                </Text>
                <TextInput
                  style={inputStyle}
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="tu@correo.com.ar o +54 9 11..."
                  placeholderTextColor={theme.textMuted}
                />

                <Text style={[styles.label, { color: theme.textMuted }]}>Contraseña</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={[inputStyle, styles.passwordInput]}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    placeholder="Tu contraseña"
                    placeholderTextColor={theme.textMuted}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eyeBtn}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={theme.textMuted} />
                    ) : (
                      <Eye size={18} color={theme.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>

                {error ? (
                  <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>
                ) : null}

                <TouchableOpacity
                  disabled={loading}
                  onPress={handleLogin}
                  style={[styles.cta, { backgroundColor: theme.cta }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.ctaText}>Entrar</Text>
                  )}
                </TouchableOpacity>

                <View style={[styles.securityNote, { backgroundColor: theme.primarySoft }]}>
                  <ShieldCheck size={16} color={theme.primary} />
                  <Text style={[styles.securityNoteText, { color: theme.primary }]}>
                    ¿Cuenta anterior sin contraseña (ej. mateo@ejemplo.com.ar)? Ingresá tu correo y tocá Entrar para crearla por única vez.
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.form}>
                <Text style={[styles.label, { color: theme.textMuted }]}>Nombre completo</Text>
                <TextInput
                  style={inputStyle}
                  value={name}
                  onChangeText={setName}
                  placeholder="Tu nombre y apellido"
                  placeholderTextColor={theme.textMuted}
                />

                <Text style={[styles.label, { color: theme.textMuted }]}>Teléfono</Text>
                <TextInput
                  style={inputStyle}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="+54 9 11 5555-0000"
                  placeholderTextColor={theme.textMuted}
                />

                <Text style={[styles.label, { color: theme.textMuted }]}>Correo electrónico</Text>
                <TextInput
                  style={inputStyle}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="tu@correo.com.ar"
                  placeholderTextColor={theme.textMuted}
                />

                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Contraseña (mínimo 8 caracteres)
                </Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={[inputStyle, styles.passwordInput]}
                    value={regPassword}
                    onChangeText={setRegPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    placeholder="Elegí una contraseña segura"
                    placeholderTextColor={theme.textMuted}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((v) => !v)}
                    style={styles.eyeBtn}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={theme.textMuted} />
                    ) : (
                      <Eye size={18} color={theme.textMuted} />
                    )}
                  </TouchableOpacity>
                </View>

                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Repetir contraseña
                </Text>
                <TextInput
                  style={inputStyle}
                  value={regConfirm}
                  onChangeText={setRegConfirm}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  placeholder="Repetí tu contraseña"
                  placeholderTextColor={theme.textMuted}
                />

                <View style={styles.typeRow}>
                  {(['Persona', 'Comercio'] as const).map((t) => (
                    <TouchableOpacity
                      key={t}
                      onPress={() => setAccountType(t)}
                      style={[
                        styles.typeBtn,
                        {
                          borderColor: accountType === t ? theme.primary : theme.border,
                          backgroundColor:
                            accountType === t ? theme.primarySoft : theme.surfaceAlt,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontWeight: '700',
                          color: accountType === t ? theme.primary : theme.textMuted,
                        }}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {accountType === 'Comercio' && (
                  <View style={styles.businessBox}>
                    <Text style={[styles.label, { color: theme.textMuted }]}>
                      Nombre del comercio
                    </Text>
                    <TextInput
                      style={inputStyle}
                      value={businessName}
                      onChangeText={setBusinessName}
                      placeholder="Ej. Café del Barrio"
                      placeholderTextColor={theme.textMuted}
                    />
                    {duplicateName && !isNewBranch && (
                      <Text style={{ fontSize: 12, color: theme.warning }}>
                        Ya existe un comercio con ese nombre. Si es otra sucursal, activá la opción de abajo.
                      </Text>
                    )}

                    <View style={styles.branchRow}>
                      <Text style={{ color: theme.text, fontSize: 13, fontWeight: '600' }}>
                        Es otra sucursal distinta
                      </Text>
                      <Switch value={isNewBranch} onValueChange={setIsNewBranch} />
                    </View>

                    {isNewBranch && (
                      <>
                        <Text style={[styles.label, { color: theme.textMuted }]}>
                          Nombre de la sucursal
                        </Text>
                        <TextInput
                          style={inputStyle}
                          value={branchName}
                          onChangeText={setBranchName}
                          placeholder="Ej. Sucursal Belgrano"
                          placeholderTextColor={theme.textMuted}
                        />
                      </>
                    )}

                    <Text style={[styles.label, { color: theme.textMuted }]}>Rubro</Text>
                    <TextInput
                      style={inputStyle}
                      value={rubro}
                      onChangeText={setRubro}
                      placeholder="Cafetería, Indumentaria, Servicios..."
                      placeholderTextColor={theme.textMuted}
                    />

                    <Text style={[styles.label, { color: theme.textMuted }]}>Barrio / Localidad</Text>
                    <TextInput
                      style={inputStyle}
                      value={neighborhood}
                      onChangeText={setNeighborhood}
                      placeholder="Ej. Palermo"
                      placeholderTextColor={theme.textMuted}
                    />

                    <Text style={[styles.label, { color: theme.textMuted }]}>Ciudad</Text>
                    <TextInput
                      style={inputStyle}
                      value={city}
                      onChangeText={setCity}
                      placeholder="Ej. CABA"
                      placeholderTextColor={theme.textMuted}
                    />

                    <Text style={[styles.label, { color: theme.textMuted }]}>
                      Slug único ({APP_DOMAIN}/{computedSlug || 'tu-comercio'})
                    </Text>
                    <TextInput
                      style={inputStyle}
                      value={slugInput}
                      onChangeText={(val) => setSlugInput(slugify(val))}
                      autoCapitalize="none"
                      placeholder={computedSlug || 'tu-comercio'}
                      placeholderTextColor={theme.textMuted}
                    />
                    {computedSlug.length >= 3 && (
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: slugTaken ? theme.danger : theme.success,
                        }}
                      >
                        {slugTaken
                          ? `Ese enlace ya está en uso en ${APP_DOMAIN}.`
                          : `Disponible: ${APP_DOMAIN}/${computedSlug}`}
                      </Text>
                    )}
                  </View>
                )}

                {error ? (
                  <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>
                ) : null}

                <TouchableOpacity
                  disabled={loading}
                  onPress={handleRegister}
                  style={[styles.cta, { backgroundColor: theme.cta }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.ctaText}>Registrarme</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { padding: 18, paddingBottom: 40, gap: 16 },
  hero: { borderRadius: 24, padding: 24, gap: 6 },
  brand: { fontSize: 30, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  heroSub: { fontSize: 13, color: '#EDE9FE', lineHeight: 19 },
  card: { borderRadius: 22, borderWidth: 1, padding: 18, gap: 16 },
  switcher: { flexDirection: 'row', borderRadius: 14, padding: 4, gap: 4 },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  switchText: { fontSize: 13, fontWeight: '700' },
  form: { gap: 10 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  typeRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  typeBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  businessBox: { gap: 8, marginTop: 4 },
  branchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  error: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  cta: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 10,
  },
  ctaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  passwordWrap: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: 44 },
  eyeBtn: { position: 'absolute', right: 10, padding: 6 },
  claimTitle: { fontSize: 18, fontWeight: '800' },
  hint: { fontSize: 12, lineHeight: 18 },
  claimActions: { flexDirection: 'row', gap: 10, marginTop: 10, alignItems: 'center' },
  backBtn: { borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18 },
  securityNote: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginTop: 6,
    alignItems: 'flex-start',
  },
  securityNoteText: { flex: 1, fontSize: 11, lineHeight: 16, fontWeight: '500' },
});
