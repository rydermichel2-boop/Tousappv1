import React, { useEffect, useMemo, useState } from 'react';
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
import { Eye, EyeOff, ShieldCheck, Smartphone } from 'lucide-react-native';
import { APP_DOMAIN, mobileApi, saveStoredToken } from '../api';
import { ThemeColors } from '../theme';
import {
  Business,
  UserSession,
  isValidE164,
  normalizeText,
  normalizeToE164,
  slugify,
} from '../types';

interface AuthScreenProps {
  theme: ThemeColors;
  businesses: Business[];
  onAuthenticated: (user: UserSession, createdBusiness?: Business) => void;
}

type AuthStep = 'form' | 'claim' | 'login-sms' | 'register-sms';

function sanitizeE164Input(val: string): string {
  const cleaned = val.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('+') ? cleaned : `+${cleaned.replace(/\+/g, '')}`;
}

export function AuthScreen({ theme, businesses, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginMethod, setLoginMethod] = useState<'password' | 'sms'>('password');
  const [step, setStep] = useState<AuthStep>('form');

  const [identifier, setIdentifier] = useState('');
  const [loginPhone, setLoginPhone] = useState('+54911');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [claimPassword, setClaimPassword] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+54911');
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

  const [smsCode, setSmsCode] = useState('');
  const [smsMaskedPhone, setSmsMaskedPhone] = useState('');
  const [smsPreviewCode, setSmsPreviewCode] = useState<string | undefined>(undefined);
  const [smsCooldown, setSmsCooldown] = useState(0);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (smsCooldown <= 0) return;
    const timer = setInterval(() => {
      setSmsCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [smsCooldown]);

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

  const resetSmsState = () => {
    setSmsCode('');
    setSmsMaskedPhone('');
    setSmsPreviewCode(undefined);
    setError('');
  };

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

  const handleSendLoginSms = async () => {
    setError('');
    const e164 = normalizeToE164(loginPhone);
    if (!isValidE164(e164)) {
      setError('Ingresá tu número en formato internacional E.164 (ej. +5491112345678).');
      return;
    }
    setLoading(true);
    const res = await mobileApi.sendSmsCode(e164, 'login');
    setLoading(false);
    if (!res.ok) {
      if (res.data?.retryAfterSec) setSmsCooldown(res.data.retryAfterSec);
      setError(res.error || 'No se pudo enviar el código SMS.');
      return;
    }
    setLoginPhone(e164);
    setSmsMaskedPhone(res.data.maskedPhone || e164);
    setSmsPreviewCode(res.data.delivery === 'preview' ? res.data.previewCode : undefined);
    setSmsCooldown(res.data.resendAfterSec || 45);
    setSmsCode('');
    setStep('login-sms');
  };

  const handleVerifyLoginSms = async () => {
    setError('');
    const cleanCode = smsCode.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setError('Ingresá el código SMS de 6 dígitos.');
      return;
    }
    setLoading(true);
    const res = await mobileApi.verifySmsCode(normalizeToE164(loginPhone), cleanCode, 'login');
    setLoading(false);
    if (!res.ok || !res.data?.token || !res.data?.user) {
      setError(res.error || 'Código incorrecto o vencido.');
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

  const validateRegisterForm = (): string | null => {
    if (name.trim().length < 2) return 'Ingresá tu nombre completo.';
    if (!isValidE164(phone)) {
      return 'Ingresá tu teléfono en formato internacional E.164 (ej. +5491112345678).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase())) {
      return 'Ingresá un correo electrónico válido.';
    }
    if (regPassword.length < 8) return 'Elegí una contraseña segura de al menos 8 caracteres.';
    if (regPassword !== regConfirm) return 'Las contraseñas no coinciden.';
    if (accountType === 'Comercio') {
      if (!businessName.trim() || !neighborhood.trim()) {
        return 'Completá el nombre del comercio y el barrio.';
      }
      if (duplicateName && !isNewBranch) {
        return `Ya existe "${duplicateName.name}". Activá sucursal distinta para continuar.`;
      }
      if (computedSlug.length < 3 || slugTaken) {
        return 'Elegí un slug único de al menos 3 caracteres.';
      }
    }
    return null;
  };

  const handleSendRegisterSms = async () => {
    setError('');
    const validationError = validateRegisterForm();
    if (validationError) {
      setError(validationError);
      return;
    }
    const e164 = normalizeToE164(phone);
    setLoading(true);
    const res = await mobileApi.sendSmsCode(e164, 'register');
    setLoading(false);
    if (!res.ok) {
      if (res.data?.retryAfterSec) setSmsCooldown(res.data.retryAfterSec);
      setError(res.error || 'No se pudo enviar el código SMS.');
      return;
    }
    setPhone(e164);
    setSmsMaskedPhone(res.data.maskedPhone || e164);
    setSmsPreviewCode(res.data.delivery === 'preview' ? res.data.previewCode : undefined);
    setSmsCooldown(res.data.resendAfterSec || 45);
    setSmsCode('');
    setStep('register-sms');
  };

  const handleVerifyRegisterSms = async () => {
    setError('');
    const cleanCode = smsCode.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setError('Ingresá el código SMS de 6 dígitos.');
      return;
    }
    const e164 = normalizeToE164(phone);
    setLoading(true);
    const verifyRes = await mobileApi.verifySmsCode(e164, cleanCode, 'register');
    if (!verifyRes.ok || !verifyRes.data?.smsProofToken) {
      setLoading(false);
      setError(verifyRes.error || 'Código incorrecto o vencido.');
      return;
    }

    const regRes = await mobileApi.register({
      name: name.trim(),
      phone: e164,
      email: email.trim().toLowerCase(),
      password: regPassword,
      smsProofToken: verifyRes.data.smsProofToken,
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

    if (!regRes.ok) {
      setError(regRes.error || 'No se pudo crear la cuenta.');
      return;
    }
    await saveStoredToken(regRes.data.token);
    onAuthenticated(regRes.data.user, regRes.data.business);
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
  ];

  const renderOtpCard = (isRegister: boolean) => (
    <View style={styles.form}>
      <View style={styles.otpHeader}>
        <Smartphone size={18} color={theme.primary} />
        <Text style={[styles.claimTitle, { color: theme.text }]}>
          Verificá tu teléfono
        </Text>
      </View>
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        Ingresá el código de 6 dígitos que enviamos por SMS a {smsMaskedPhone}. Vence en 5 minutos.
      </Text>

      {smsPreviewCode ? (
        <View style={[styles.securityNote, { backgroundColor: theme.primarySoft }]}>
          <ShieldCheck size={16} color={theme.primary} />
          <Text style={[styles.securityNoteText, { color: theme.primary, fontWeight: '700' }]}>
            Modo prueba local — código SMS: {smsPreviewCode}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.label, { color: theme.textMuted }]}>Código de 6 dígitos</Text>
      <TextInput
        style={[inputStyle, styles.otpInput]}
        value={smsCode}
        onChangeText={(val) => setSmsCode(val.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={6}
        placeholder="000000"
        placeholderTextColor={theme.textMuted}
      />

      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}

      <TouchableOpacity
        disabled={loading}
        onPress={isRegister ? handleVerifyRegisterSms : handleVerifyLoginSms}
        style={[styles.cta, { backgroundColor: theme.cta }]}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.ctaText}>
            {isRegister ? 'Verificar y crear cuenta' : 'Verificar e ingresar'}
          </Text>
        )}
      </TouchableOpacity>

      <View style={styles.otpFooter}>
        <TouchableOpacity
          onPress={() => {
            resetSmsState();
            setStep('form');
          }}
        >
          <Text style={{ color: theme.textMuted, fontSize: 13, fontWeight: '600' }}>
            Cambiar número
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={loading || smsCooldown > 0}
          onPress={isRegister ? handleSendRegisterSms : handleSendLoginSms}
        >
          <Text
            style={{
              color: smsCooldown > 0 ? theme.textMuted : theme.primary,
              fontSize: 13,
              fontWeight: '700',
            }}
          >
            {smsCooldown > 0 ? `Reenviar en ${smsCooldown}s` : 'Reenviar código'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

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
                  setStep('form');
                  resetSmsState();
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
                  setStep('form');
                  resetSmsState();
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

            {step === 'login-sms' ? (
              renderOtpCard(false)
            ) : step === 'register-sms' ? (
              renderOtpCard(true)
            ) : step === 'claim' ? (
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
                <View style={[styles.methodRow, { backgroundColor: theme.surfaceAlt }]}>
                  {(
                    [
                      { id: 'password', label: 'Con contraseña' },
                      { id: 'sms', label: 'Con código SMS' },
                    ] as const
                  ).map((item) => {
                    const active = loginMethod === item.id;
                    return (
                      <TouchableOpacity
                        key={item.id}
                        onPress={() => {
                          setLoginMethod(item.id);
                          setError('');
                        }}
                        style={[
                          styles.methodBtn,
                          active && { backgroundColor: theme.surface },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: active ? theme.primary : theme.textMuted,
                          }}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {loginMethod === 'password' ? (
                  <>
                    <Text style={[styles.label, { color: theme.textMuted }]}>
                      Teléfono o correo electrónico
                    </Text>
                    <TextInput
                      style={inputStyle}
                      value={identifier}
                      onChangeText={setIdentifier}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      placeholder="tu@correo.com.ar o +5491112345678"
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
                  </>
                ) : (
                  <>
                    <Text style={[styles.label, { color: theme.textMuted }]}>
                      Número de teléfono (formato E.164)
                    </Text>
                    <TextInput
                      style={inputStyle}
                      value={loginPhone}
                      onChangeText={(val) => setLoginPhone(sanitizeE164Input(val))}
                      keyboardType="phone-pad"
                      autoComplete="tel"
                      placeholder="+5491112345678"
                      placeholderTextColor={theme.textMuted}
                    />
                    <Text style={[styles.helper, { color: theme.textMuted }]}>
                      Usá código de país + área + número sin espacios. Ej. +5491112345678
                    </Text>

                    {error ? (
                      <Text style={[styles.error, { color: theme.danger }]}>{error}</Text>
                    ) : null}

                    <TouchableOpacity
                      disabled={loading || smsCooldown > 0}
                      onPress={handleSendLoginSms}
                      style={[
                        styles.cta,
                        { backgroundColor: smsCooldown > 0 ? theme.textMuted : theme.cta },
                      ]}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.ctaText}>
                          {smsCooldown > 0 ? `Esperá ${smsCooldown}s` : 'Enviar código SMS'}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </>
                )}

                <View style={[styles.securityNote, { backgroundColor: theme.primarySoft }]}>
                  <ShieldCheck size={16} color={theme.primary} />
                  <Text style={[styles.securityNoteText, { color: theme.primary }]}>
                    Tu sesión se guarda cifrada en el dispositivo con Expo SecureStore.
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

                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Teléfono (formato E.164)
                </Text>
                <TextInput
                  style={inputStyle}
                  value={phone}
                  onChangeText={(val) => setPhone(sanitizeE164Input(val))}
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  placeholder="+5491112345678"
                  placeholderTextColor={theme.textMuted}
                />
                <Text style={[styles.helper, { color: theme.textMuted }]}>
                  Te enviaremos un código SMS de 6 dígitos. Ej. +5491112345678
                </Text>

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
                  disabled={loading || smsCooldown > 0}
                  onPress={handleSendRegisterSms}
                  style={[
                    styles.cta,
                    { backgroundColor: smsCooldown > 0 ? theme.textMuted : theme.cta },
                  ]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.ctaText}>
                      {smsCooldown > 0
                        ? `Esperá ${smsCooldown}s`
                        : 'Continuar y verificar por SMS'}
                    </Text>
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
  methodRow: { flexDirection: 'row', borderRadius: 12, padding: 3, gap: 4, marginBottom: 4 },
  methodBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  form: { gap: 10 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  helper: { fontSize: 11, marginTop: -4 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  otpHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  otpInput: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 10,
  },
  otpFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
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
