import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, StyleSheet, ScrollView,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  Animated, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Note, Mood, MOODS, CARD_COLORS } from '../../utils/types';
import { saveNote, generateId } from '../../utils/storage';

const APP_NAME_KEY = '@priyes_app_name';
const DEFAULT_NAME  = "Priye's Note";

const PROMPTS = [
  "What made your heart smile today?",
  "Describe a moment that felt like magic...",
  "What are you grateful for right now?",
  "What dream visited you last night?",
  "A thought you've been carrying...",
  "What does your soul need to say?",
  "Write about something beautiful you noticed...",
  "What would you tell your past self?",
  "How does today feel in one colour?",
  "What surprised you today?",
];

export default function WriteScreen() {
  // ── diary entry state ────────────────────────────────────────
  const [title, setTitle]               = useState('');
  const [content, setContent]           = useState('');
  const [selectedMood, setSelectedMood] = useState<Mood>('dreamy');
  const [saving, setSaving]             = useState(false);
  const [saved, setSaved]               = useState(false);
  const [wordCount, setWordCount]       = useState(0);
  const [prompt]                        = useState(PROMPTS[Math.floor(Math.random() * PROMPTS.length)]);

  // ── app name state ───────────────────────────────────────────
  const [appName, setAppName]           = useState(DEFAULT_NAME);
  const [editingName, setEditingName]   = useState(false);
  const [draftName, setDraftName]       = useState(DEFAULT_NAME);
  const nameInputRef                    = useRef<TextInput>(null);
  const nameUnderlineAnim               = useRef(new Animated.Value(0)).current;

  // ── animation refs ───────────────────────────────────────────
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const saveAnim  = useRef(new Animated.Value(1)).current;
  const glowAnim  = useRef(new Animated.Value(0)).current;

  // ── load saved app name on mount ────────────────────────────
  useEffect(() => {
    AsyncStorage.getItem(APP_NAME_KEY).then(val => {
      if (val) { setAppName(val); setDraftName(val); }
    });

    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 60,   friction: 8, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2500, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2500, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // ── enter edit mode for title ────────────────────────────────
  const startNameEdit = () => {
    setDraftName(appName);
    setEditingName(true);
    Animated.timing(nameUnderlineAnim, { toValue: 1, duration: 250, useNativeDriver: false }).start();
    setTimeout(() => nameInputRef.current?.focus(), 50);
  };

  // ── confirm + save new name ──────────────────────────────────
  const commitName = async () => {
    const trimmed = draftName.trim();
    const final   = trimmed.length > 0 ? trimmed : DEFAULT_NAME;
    setAppName(final);
    setDraftName(final);
    setEditingName(false);
    Animated.timing(nameUnderlineAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
    await AsyncStorage.setItem(APP_NAME_KEY, final);
  };

  // ── cancel edit ──────────────────────────────────────────────
  const cancelNameEdit = () => {
    setDraftName(appName);
    setEditingName(false);
    Animated.timing(nameUnderlineAnim, { toValue: 0, duration: 200, useNativeDriver: false }).start();
  };

  // ── diary helpers ────────────────────────────────────────────
  const handleContentChange = (text: string) => {
    setContent(text);
    const words = text.trim().split(/\s+/).filter(w => w.length > 0);
    setWordCount(text.trim() === '' ? 0 : words.length);
  };

  const handleSave = async () => {
    if (!content.trim()) {
      Alert.alert('Empty page', 'Please write something before saving 🌸');
      return;
    }
    setSaving(true);
    Animated.sequence([
      Animated.timing(saveAnim, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(saveAnim, { toValue: 1,    duration: 100, useNativeDriver: true }),
    ]).start();

    const note: Note = {
      id:        generateId(),
      title:     title.trim() || prompt,
      content:   content.trim(),
      mood:      selectedMood,
      date:      new Date().toISOString(),
      createdAt: Date.now(),
      color:     CARD_COLORS[Math.floor(Math.random() * CARD_COLORS.length)],
    };

    await saveNote(note);
    setSaving(false);
    setSaved(true);

    setTimeout(() => {
      setTitle('');
      setContent('');
      setWordCount(0);
      setSelectedMood('dreamy');
      setSaved(false);
    }, 2000);
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  // animated underline width for name editing
  const underlineWidth = nameUnderlineAnim.interpolate({
    inputRange: [0, 1], outputRange: ['0%', '100%'],
  });

  return (
    <LinearGradient colors={['#0D0A14', '#16102A', '#0D0A14']} style={styles.container}>
      {/* Ambient orbs */}
      <Animated.View style={[styles.orb1, {
        opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.28] })
      }]} />
      <Animated.View style={[styles.orb2, {
        opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.20] })
      }]} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── APP HEADER ── */}
          <Animated.View style={[styles.header, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

            {/* ── Editable title ── */}
            <TouchableOpacity
              onPress={startNameEdit}
              activeOpacity={editingName ? 1 : 0.7}
              style={styles.nameTouchable}
            >
              {editingName ? (
                /* INPUT MODE */
                <View style={styles.nameEditRow}>
                  <TextInput
                    ref={nameInputRef}
                    style={styles.nameInput}
                    value={draftName}
                    onChangeText={setDraftName}
                    onSubmitEditing={commitName}
                    onBlur={commitName}
                    maxLength={32}
                    returnKeyType="done"
                    selectTextOnFocus
                    textAlign="center"
                  />
                  {/* animated underline that grows in */}
                  <Animated.View style={[styles.nameUnderline, { width: underlineWidth }]} />
                </View>
              ) : (
                /* DISPLAY MODE — tap to edit */
                <View style={styles.nameDisplayRow}>
                  <Text style={styles.appName}>{appName}</Text>
                  {/* subtle pencil hint */}
                  <Text style={styles.nameEditHint}>✏️</Text>
                </View>
              )}
            </TouchableOpacity>

            <Text style={styles.dateText}>{today}</Text>
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerGem}>✦</Text>
              <View style={styles.dividerLine} />
            </View>
          </Animated.View>

          {/* ── WRITING PROMPT ── */}
          <Animated.View style={[styles.promptBox, { opacity: fadeAnim }]}>
            <Text style={styles.promptLabel}>✨ today's whisper</Text>
            <Text style={styles.promptText}>"{prompt}"</Text>
          </Animated.View>

          {/* ── PAPER CARD ── */}
          <Animated.View style={[styles.paper, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {Array.from({ length: 18 }).map((_, i) => (
              <View key={i} style={[styles.paperLine, { top: 54 + i * 34 }]} />
            ))}

            <TextInput
              style={styles.titleInput}
              placeholder="give this page a name..."
              placeholderTextColor="#B39DDBAA"
              value={title}
              onChangeText={setTitle}
              maxLength={60}
              returnKeyType="next"
            />
            <View style={styles.titleUnderline} />

            <TextInput
              style={styles.contentInput}
              placeholder="let your thoughts flow like ink..."
              placeholderTextColor="#9F7AEAAA"
              value={content}
              onChangeText={handleContentChange}
              multiline
              textAlignVertical="top"
              scrollEnabled={false}
            />

            <Text style={styles.wordCount}>{wordCount} words  🌸</Text>
          </Animated.View>

          {/* ── MOOD PICKER ── */}
          <Animated.View style={[styles.section, { opacity: fadeAnim }]}>
            <Text style={styles.sectionLabel}>how are you feeling?</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {(Object.entries(MOODS) as [Mood, typeof MOODS[Mood]][]).map(([key, mood]) => (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.moodChip,
                    selectedMood === key && { backgroundColor: mood.color + '30', borderColor: mood.color },
                  ]}
                  onPress={() => setSelectedMood(key)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                  <Text style={[styles.moodLabel, selectedMood === key && { color: mood.color }]}>
                    {mood.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>

          {/* ── SAVE BUTTON ── */}
          <Animated.View style={{ transform: [{ scale: saveAnim }] }}>
            <TouchableOpacity
              onPress={handleSave}
              disabled={saving || saved}
              activeOpacity={0.85}
              style={styles.saveWrapper}
            >
              <LinearGradient
                colors={saved ? ['#86EFAC', '#4ADE80'] : ['#6D28D9', '#A855F7', '#C084FC']}
                style={styles.saveGradient}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              >
                <Text style={styles.saveText}>
                  {saved ? '✓  Saved to your diary' : saving ? 'Saving...' : 'Save to Diary  🌸'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <View style={{ height: 120 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex:      { flex: 1 },
  container: { flex: 1 },
  scroll:    { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 60 },

  orb1: {
    position: 'absolute', width: 220, height: 220,
    borderRadius: 110, backgroundColor: '#7C3AED',
    top: -70, right: -70,
  },
  orb2: {
    position: 'absolute', width: 160, height: 160,
    borderRadius: 80, backgroundColor: '#A855F7',
    bottom: 220, left: -60,
  },

  // ── Header ──────────────────────────────────────────────────
  header: { alignItems: 'center', marginBottom: 22 },

  // Touch target for the whole title area
  nameTouchable: { alignItems: 'center', marginBottom: 2 },

  // Display mode
  nameDisplayRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  appName: {
    fontFamily: 'Pacifico_400Regular',
    fontSize: 36, color: '#E8D5FF',
    textShadowColor: '#A855F7',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 22,
  },
  nameEditHint: {
    fontSize: 16, opacity: 0.55, marginTop: 4,
  },

  // Edit mode
  nameEditRow: { alignItems: 'center', width: '100%' },
  nameInput: {
    fontFamily: 'Pacifico_400Regular',
    fontSize: 34, color: '#E8D5FF',
    textShadowColor: '#A855F7',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
    textAlign: 'center',
    paddingVertical: 2,
    minWidth: 160,
  },
  nameUnderline: {
    height: 2, backgroundColor: '#C084FC',
    borderRadius: 1, marginTop: 4, alignSelf: 'center',
  },

  dateText: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 16, color: '#8B7AAA', marginTop: 6,
  },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, width: '65%' },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#2D1B5E' },
  dividerGem:  { color: '#7B5FC4', fontSize: 12, marginHorizontal: 10 },

  // ── Prompt ──────────────────────────────────────────────────
  promptBox: {
    backgroundColor: '#2D1B5E44',
    borderRadius: 16, padding: 16, marginBottom: 20,
    borderWidth: 1, borderColor: '#5B3FA044',
  },
  promptLabel: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 12, color: '#8B7AAA', letterSpacing: 1.5, marginBottom: 6,
  },
  promptText: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 18, color: '#D4C4F0', lineHeight: 26, fontStyle: 'italic',
  },

  // ── Paper ───────────────────────────────────────────────────
  paper: {
    backgroundColor: '#FAF5FF', borderRadius: 22,
    padding: 24, paddingTop: 20, minHeight: 380,
    marginBottom: 22, overflow: 'hidden', position: 'relative',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3, shadowRadius: 22, elevation: 12,
  },
  paperLine: {
    position: 'absolute', left: 24, right: 24,
    height: 1, backgroundColor: '#E9D8FD',
  },
  titleInput: {
    fontFamily: 'DancingScript_700Bold',
    fontSize: 26, color: '#2D1B5E', marginBottom: 4, zIndex: 1,
  },
  titleUnderline: { height: 1.5, backgroundColor: '#B39DDB', marginBottom: 16, zIndex: 1 },
  contentInput: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 20, color: '#3D2A6E', lineHeight: 34, minHeight: 280, zIndex: 1,
  },
  wordCount: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 13, color: '#B39DDB', textAlign: 'right', marginTop: 8,
  },

  // ── Mood ────────────────────────────────────────────────────
  section: { marginBottom: 22 },
  sectionLabel: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 14, color: '#8B7AAA', letterSpacing: 1, marginBottom: 12,
  },
  moodChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 20, borderWidth: 1.5,
    borderColor: '#2D1B5E', marginRight: 8,
    backgroundColor: '#16102A',
  },
  moodEmoji: { fontSize: 16 },
  moodLabel: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 15, color: '#8B7AAA',
  },

  // ── Save ────────────────────────────────────────────────────
  saveWrapper: { borderRadius: 18, overflow: 'hidden' },
  saveGradient: { paddingVertical: 19, alignItems: 'center', borderRadius: 18 },
  saveText: {
    fontFamily: 'DancingScript_700Bold',
    fontSize: 21, color: '#FFFFFF', letterSpacing: 0.5,
  },
});
