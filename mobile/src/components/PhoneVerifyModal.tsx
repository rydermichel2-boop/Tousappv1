import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ShieldCheck, Smartphone, X } from 'lucide-react-native';
import { mobileApi } from '../api';
import { ThemeColors } from '../theme';
import { UserSession, isValidE164, normalizeToE164 } from '../types';

interface PhoneVerifyModalProps {
  visible: boolean;
  theme: ThemeColors;
  initialPhone: string;
  onClose: () => void;
  onVerified: (user: UserSession) => void;
}

export function PhoneVerifyModal({
  visible,
  theme,
  initialPhone,
  onClose,
  onVerified,
}: PhoneVerifyModalProps) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState(initialPhone || '+54911');
  const [code, setCode] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [previewCode, setPreviewCode] = useState<string | undefined>(undefined);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setStep('phone');
    setPhone(initialPhone ? normalizeToE164(initialPhone) : '+54911');
    setCode('');
    setMaskedPhone('');
    setPreviewCode(undefined);
    setCooldown(0);
    setError('');
  }, [visible, initialPhone]);

  useEffect(() => {
    if (!visible || cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, cooldown]);

  const handleSend = async () => {
    setError('');
    const e164 = normalizeToE164(phone);
    if (!isValidE164(e164)) {
      setError('Usá formato internacional E.164 (ej. +5491112345678).');
      return;
    }
    setLoading(true);
    const res = await mobileApi.sendSmsCode(e164, 'verify-phone');
    setLoading(false);
    if (!res.ok) {
      if (res.data?.retryAfterSec) setCooldown(res.data.retryAfterSec);
      setError(res.error || 'No se pudo enviar el código SMS.');
      return;
    }
    setPhone(e164);
    setMaskedPhone(res.data.maskedPhone || e164);
    setPreviewCode(res.data.delivery === 'preview' ? res.data.previewCode : undefined);
    setCooldown(res.data.resendAfterSec || 45);
    setCode('');
    setStep('code');
  };

  const handleVerify = async () => {
    setError('');
    const cleanCode = code.replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      setError('Ingresá el código SMS de 6 dígitos.');
      return;
    }
    setLoading(true);
    const res = await mobileApi.verifySmsCode(normalizeToE164(phone), cleanCode, 'verify-phone');
    setLoading(false);
    if (!res.ok || !res.data?.user) {
      setError(res.error || 'No se pudo verificar el código.');
      return;
    }
    onVerified(res.data.user);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Smartphone size={18} color={theme.primary} />
              <Text style={[styles.title, { color: theme.text }]}>
                {step === 'phone' ? 'Verificar teléfono por SMS' : 'Ingresá tu código SMS'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={theme.textMuted} />
            </TouchableOpacity>
          </View>

          {step === 'phone' ? (
            <View style={styles.body}>
              <Text style={[styles.desc, { color: theme.textMuted }]}>
                Ingresá tu número en formato internacional E.164 (código de país + área + número, sin espacios ni guiones).
              </Text>

              <Text style={[styles.label, { color: theme.textMuted }]}>Número (E.164)</Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                ]}
                value={phone}
                onChangeText={(val) => {
                  const cleaned = val.replace(/[^\d+]/g, '');
                  setPhone(cleaned.startsWith('+') ? cleaned : `+${cleaned.replace(/\+/g, '')}`);
                }}
                keyboardType="phone-pad"
                autoComplete="tel"
                placeholder="+5491112345678"
                placeholderTextColor={theme.textMuted}
              />
              <Text style={[styles.helper, { color: theme.textMuted }]}>
                Ejemplo Argentina: +5491112345678
              </Text>

              {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}

              <TouchableOpacity
                disabled={loading || cooldown > 0}
                onPress={handleSend}
                style={[
                  styles.cta,
                  { backgroundColor: cooldown > 0 ? theme.textMuted : theme.primary },
                ]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.ctaText}>
                    {cooldown > 0 ? `Esperá ${cooldown}s` : 'Enviar código de 6 dígitos'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.body}>
              <Text style={[styles.desc, { color: theme.textMuted }]}>
                Enviamos un código de 6 dígitos a {maskedPhone}. Vence en 5 minutos.
              </Text>

              {previewCode ? (
                <View style={[styles.previewBox, { backgroundColor: theme.primarySoft }]}>
                  <ShieldCheck size={16} color={theme.primary} />
                  <Text style={[styles.previewText, { color: theme.primary }]}>
                    Modo prueba local — código: {previewCode}
                  </Text>
                </View>
              ) : null}

              <Text style={[styles.label, { color: theme.textMuted }]}>Código de 6 dígitos</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.otpInput,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.border, color: theme.text },
                ]}
                value={code}
                onChangeText={(val) => setCode(val.replace(/\D/g, '').slice(0, 6))}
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
                onPress={handleVerify}
                style={[styles.cta, { backgroundColor: theme.cta }]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.ctaText}>Confirmar número</Text>
                )}
              </TouchableOpacity>

              <View style={styles.footerRow}>
                <TouchableOpacity
                  onPress={() => {
                    setStep('phone');
                    setError('');
                  }}
                >
                  <Text style={{ color: theme.textMuted, fontSize: 13, fontWeight: '600' }}>
                    Cambiar número
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity disabled={loading || cooldown > 0} onPress={handleSend}>
                  <Text
                    style={{
                      color: cooldown > 0 ? theme.textMuted : theme.primary,
                      fontSize: 13,
                      fontWeight: '700',
                    }}
                  >
                    {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar código'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  title: { fontSize: 17, fontWeight: '800' },
  closeBtn: { padding: 4 },
  body: { gap: 10 },
  desc: { fontSize: 13, lineHeight: 19 },
  label: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  helper: { fontSize: 11 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  otpInput: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 10,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  previewText: { fontSize: 12, fontWeight: '700', flex: 1 },
  error: { fontSize: 12, fontWeight: '600' },
  cta: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  ctaText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
});
