import DateTimePicker from "@react-native-community/datetimepicker";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import {
  CalendarDays,
  CheckCircle2,
  FileText,
  Info,
  Paperclip,
  Send,
  X,
} from "lucide-react-native";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader, AppText, Button, Card, IconBox, TextField } from "@/components/ui";
import { DEMANDE_TYPES, DemandeKind } from "@/constants/demandes";
import { COLORS, SIZES } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import demandeService from "@/services/demande.service";
import { getErrorMessage } from "@/utils/handleApiError";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // limite du serveur

// aujourd'hui à 00:00 (pour comparer uniquement les jours)
const getToday = () => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return t;
};

// 15/08/2026
const formatDisplay = (d: Date) =>
  d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });

const formatSize = (bytes?: number) =>
  !bytes ? "" : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} Ko` : `${(bytes / 1024 / 1024).toFixed(1)} Mo`;

export default function NouvelleDemandeScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { userInfo } = useAuth();
  const queryClient = useQueryClient();

  const [type, setType] = useState<DemandeKind | null>(null);
  const [motif, setMotif] = useState("");
  const [date, setDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const mutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("type", type!);
      formData.append("motif", motif.trim());
      formData.append("idP", String(userInfo?.id));
      formData.append("date", formatDisplay(date!)); // "15/08/2026"
      // justificatif facultatif
      if (file) {
        formData.append("pdf", {
          uri: file.uri,
          name: file.name || "document.pdf",
          type: "application/pdf",
        } as any);
      }
      await demandeService.register(formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demandes", Number(userInfo?.id)] });
      Alert.alert(
        "Demande envoyée",
        "L'administration a reçu votre demande. Vous serez notifié de sa réponse.",
        [{ text: "OK", onPress: () => navigation.goBack() }],
      );
    },
    onError: (error) => Alert.alert("Envoi impossible", getErrorMessage(error)),
  });

  const handleSubmit = () => {
    const stop = (m: string) => Alert.alert("Information", m);
    if (!type) return stop("Choisissez le type de demande.");
    if (!motif.trim()) return stop("Expliquez le motif de votre demande.");
    if (!date) return stop("Choisissez la date concernée.");
    if (date < getToday()) return stop("La date doit être aujourd'hui ou plus tard.");
    mutation.mutate();
  };

  const handleAttachment = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    if (asset.size && asset.size > MAX_FILE_SIZE) {
      Alert.alert("Fichier trop volumineux", "Le PDF ne doit pas dépasser 10 Mo.");
      return;
    }
    setFile(asset);
  };

  const handleDateChange = (_event: unknown, selected: Date) => {
    setShowPicker(false);
    const chosen = new Date(selected);
    chosen.setHours(0, 0, 0, 0);
    setDate(chosen);
  };

  // informations obligatoires (le PDF est facultatif)
  const steps = [!!type, !!motif.trim(), !!date];
  const done = steps.filter(Boolean).length;

  return (
    <View style={styles.container}>
      <AppHeader
        title="Nouvelle demande"
        subtitle={`${done}/3 informations complétées`}
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + SIZES.space2XL },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AppText variant="title" style={styles.section}>
            1. Type de demande
          </AppText>
          <View style={styles.types}>
            {DEMANDE_TYPES.map((t) => {
              const selected = type === t.value;
              return (
                <View key={t.value} style={styles.typeItem}>
                  <Card
                    onPress={() => setType(t.value)}
                    highlighted={selected}
                    style={styles.typeCard}
                    accessibilityLabel={t.label}
                  >
                    <IconBox icon={t.icon} color={t.color} size={42} solid={selected} />
                    <AppText variant="subtitle">{t.label}</AppText>
                    <AppText variant="caption" numberOfLines={2}>
                      {t.description}
                    </AppText>
                  </Card>
                </View>
              );
            })}
          </View>

          <AppText variant="title" style={styles.section}>
            2. Détails
          </AppText>
          <Card>
            <TextField
              label="Motif"
              placeholder="Expliquez votre demande en quelques phrases..."
              value={motif}
              onChangeText={setMotif}
              multiline
              maxLength={255}
              hint={`${motif.length}/255 caractères`}
            />

            <AppText variant="label" style={{ marginBottom: SIZES.spaceSM }}>
              Date concernée
            </AppText>
            <Pressable
              style={styles.dateInput}
              onPress={() => setShowPicker(true)}
              accessibilityRole="button"
              accessibilityLabel={`Date : ${date ? formatDisplay(date) : "non choisie"}`}
            >
              <CalendarDays size={20} color={COLORS.primary} />
              <AppText style={{ flex: 1 }} color={date ? COLORS.text : COLORS.textMuted}>
                {date ? formatDisplay(date) : "Choisir une date"}
              </AppText>
              {date && (
                <Pressable onPress={() => setDate(null)} hitSlop={10}>
                  <X size={18} color={COLORS.textSecondary} />
                </Pressable>
              )}
            </Pressable>
            {showPicker && (
              <DateTimePicker
                value={date ?? new Date()}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                minimumDate={getToday()}
                onValueChange={handleDateChange}
                  onDismiss={() => setShowPicker(false)}
              />
            )}
          </Card>

          <AppText variant="title" style={styles.section}>
            3. Justificatif (PDF, facultatif)
          </AppText>
          {!file ? (
            <Pressable
              onPress={handleAttachment}
              style={({ pressed }) => [styles.dropzone, pressed && { opacity: 0.8 }]}
              accessibilityRole="button"
              accessibilityLabel="Ajouter un fichier PDF"
            >
              <IconBox icon={Paperclip} color={COLORS.primary} size={48} />
              <AppText variant="subtitle" color={COLORS.primary}>
                Ajouter un fichier
              </AppText>
              <AppText variant="caption">PDF uniquement, 10 Mo maximum</AppText>
            </Pressable>
          ) : (
            <Card style={styles.fileCard}>
              <IconBox icon={FileText} color={COLORS.danger} size={44} />
              <View style={{ flex: 1 }}>
                <AppText weight="700" numberOfLines={1}>
                  {file.name}
                </AppText>
                <View style={styles.fileOk}>
                  <CheckCircle2 size={14} color={COLORS.success} />
                  <AppText variant="caption" color={COLORS.success}>
                    Prêt à envoyer {formatSize(file.size) && `· ${formatSize(file.size)}`}
                  </AppText>
                </View>
              </View>
              <Pressable
                onPress={() => setFile(null)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Retirer le fichier"
                style={styles.removeButton}
              >
                <X size={18} color={COLORS.textSecondary} />
              </Pressable>
            </Card>
          )}

          <View style={styles.info}>
            <Info size={18} color={COLORS.info} />
            <AppText variant="caption" color={COLORS.info} style={{ flex: 1 }}>
              Votre demande est transmise à l&apos;administration. Vous recevrez une
              notification dès qu&apos;elle sera traitée.
            </AppText>
          </View>

          <Button
            title={mutation.isPending ? "Envoi..." : "Envoyer la demande"}
            icon={Send}
            onPress={handleSubmit}
            loading={mutation.isPending}
            style={{ marginTop: SIZES.spaceXL }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.spaceLG },
  section: { marginTop: SIZES.spaceMD, marginBottom: SIZES.spaceMD },
  types: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  typeItem: { width: "50%", padding: 6 },
  typeCard: { gap: 6, minHeight: 132 },
  dateInput: {
    minHeight: SIZES.inputHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: SIZES.spaceMD,
    paddingHorizontal: SIZES.spaceLG,
    borderRadius: SIZES.radiusMD,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  dropzone: {
    alignItems: "center",
    gap: 6,
    paddingVertical: SIZES.spaceXL,
    borderRadius: SIZES.radiusLG,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: COLORS.primaryLight,
    backgroundColor: COLORS.primarySoft,
  },
  fileCard: { flexDirection: "row", alignItems: "center", gap: SIZES.spaceMD },
  fileOk: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  removeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flexDirection: "row",
    gap: SIZES.spaceSM,
    marginTop: SIZES.spaceLG,
    padding: SIZES.spaceMD,
    borderRadius: SIZES.radiusMD,
    backgroundColor: COLORS.infoLight,
  },
});
