import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Dimensions, Animated, FlatList, Alert, ScrollView,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Note, MOODS } from '../../utils/types';
import { getAllNotes, formatDate } from '../../utils/storage';

const APP_NAME_KEY = '@priyes_app_name';
const DEFAULT_NAME  = "Priye's Note";

const { width } = Dimensions.get('window');

const THEMES = [
  { id: 'night', label: '🌙', bg: ['#0D0A14', '#2D1B5E'] as [string, string], text: '#F3EBFF', accent: '#C084FC' },
  { id: 'rose',  label: '🌸', bg: ['#FDF2F8', '#FCE7F3'] as [string, string], text: '#4A044E', accent: '#A21CAF' },
  { id: 'ocean', label: '🌊', bg: ['#0C4A6E', '#075985'] as [string, string], text: '#E0F2FE', accent: '#7DD3FC' },
  { id: 'gold',  label: '✨', bg: ['#1C1003', '#3D2B06'] as [string, string], text: '#FEF3C7', accent: '#F0D080' },
];

type Step = 'list' | 'preview';

export default function SendScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selected, setSelected] = useState<Note | null>(null);
  const [theme, setTheme] = useState(THEMES[0]);
  const [capturing, setCapturing] = useState(false);
  const [step, setStep] = useState<Step>('list');
  const [appName, setAppName] = useState(DEFAULT_NAME);

  const cardRef = useRef<View>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  useFocusEffect(useCallback(() => {
    fadeAnim.setValue(0);
    getAllNotes().then(data => {
      setNotes(data);
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    });
    AsyncStorage.getItem(APP_NAME_KEY).then(val => {
      if (val) setAppName(val);
    });
    setStep('list');
  }, []));

  const goToPreview = (note: Note) => {
    setSelected(note);
    slideAnim.setValue(width);
    setStep('preview');
    Animated.spring(slideAnim, {
      toValue: 0, tension: 65, friction: 10, useNativeDriver: true,
    }).start();
  };

  const goBack = () => {
    Animated.timing(slideAnim, {
      toValue: width, duration: 260, useNativeDriver: true,
    }).start(() => setStep('list'));
  };

  const handleShare = async () => {
    if (!selected || !cardRef.current) return;
    setCapturing(true);
    try {
      const uri = await captureRef(cardRef, { format: 'png', quality: 1.0 });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: `Share "${selected.title}"`,
        });
      } else {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status === 'granted') {
          await MediaLibrary.saveToLibraryAsync(uri);
          Alert.alert('Saved 🌸', 'Your page has been saved to your gallery.');
        } else {
          Alert.alert('Permission needed', 'Please allow gallery access to save images.');
        }
      }
    } catch (e) {
      Alert.alert('Oops', 'Something went wrong. Please try again.');
    }
    setCapturing(false);
  };

  // ── NOTE ROW CARD ──────────────────────────────────────────────
  const NoteListCard = ({ item, index }: { item: Note; index: number }) => {
    const mood = MOODS[item.mood];
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const onPressIn = () =>
      Animated.spring(scaleAnim, { toValue: 0.97, useNativeDriver: true, speed: 30 }).start();
    const onPressOut = () =>
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 30 }).start();

    return (
      <Animated.View style={[
        styles.noteCard,
        {
          opacity: fadeAnim,
          transform: [
            { scale: scaleAnim },
            {
              translateY: fadeAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20 + index * 5, 0],
              }),
            },
          ],
        },
      ]}>
        <TouchableOpacity
          onPress={() => goToPreview(item)}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          activeOpacity={1}
        >
          <LinearGradient colors={[item.color + '28', '#1A1230']} style={styles.noteCardGrad}>
            <View style={[styles.noteAccentBar, { backgroundColor: item.color }]} />
            <View style={styles.noteCardBody}>
              <View style={styles.noteCardTop}>
                <View style={styles.noteMoodRow}>
                  <Text style={styles.noteMoodEmoji}>{mood.emoji}</Text>
                  <Text style={[styles.noteMoodLabel, { color: mood.color }]}>{mood.label}</Text>
                </View>
                <Text style={styles.noteCardDate}>
                  {new Date(item.date).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', year: 'numeric',
                  })}
                </Text>
              </View>
              <Text style={styles.noteCardTitle} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.noteCardPreview} numberOfLines={2}>{item.content}</Text>
            </View>
            <View style={styles.noteChevron}>
              <Text style={[styles.noteChevronText, { color: item.color }]}>›</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // ── SHARE CARD (captured as PNG) ───────────────────────────────
  const ShareCard = () => {
    if (!selected) return null;
    const mood = MOODS[selected.mood];
    const t = theme;
    return (
      <View ref={cardRef} style={styles.shareCard} collapsable={false}>
        <LinearGradient colors={t.bg} style={styles.shareCardInner}>
          <View style={[styles.shareHeader, { backgroundColor: t.accent + '22' }]}>
            <Text style={[styles.shareAppName, { color: t.accent }]}>{appName}</Text>
            <Text style={[styles.shareFlourish, { color: t.accent }]}>— ✦ —</Text>
          </View>
          <View style={[styles.shareMoodBadge, { borderColor: t.accent + '55' }]}>
            <Text style={styles.shareMoodEmoji}>{mood.emoji}</Text>
            <Text style={[styles.shareMoodText, { color: t.accent }]}>{mood.label}</Text>
          </View>
          <Text style={[styles.shareDate, { color: t.text + 'BB' }]}>{formatDate(selected.date)}</Text>
          <View style={[styles.shareDivider, { backgroundColor: t.accent + '44' }]} />
          <Text style={[styles.shareTitle, { color: t.text }]}>{selected.title}</Text>
          <Text style={[styles.shareContent, { color: t.text + 'CC' }]} numberOfLines={13}>
            {selected.content}
          </Text>
          <View style={styles.shareFooterWrap}>
            <View style={[styles.shareDivider, { backgroundColor: t.accent + '44' }]} />
            <Text style={[styles.shareFooter, { color: t.accent + 'AA' }]}>
              {'🦋  written with love  🦋'}
            </Text>
          </View>
        </LinearGradient>
      </View>
    );
  };

  // ── RENDER ─────────────────────────────────────────────────────
  return (
    <LinearGradient colors={['#0D0A14', '#16102A', '#0D0A14']} style={styles.container}>

      {/* ── STEP 1: ALL NOTES LIST ── */}
      {step === 'list' && (
        <Animated.View style={[styles.flex, { opacity: fadeAnim }]}>
          <View style={styles.listHeader}>
            <Text style={styles.headerTitle}>Share a Page</Text>
            <Text style={styles.headerSub}>tap a memory to create your image</Text>
          </View>

          {notes.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>🦋</Text>
              <Text style={styles.emptyText}>
                {'Write something first,\nthen share it here'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={notes}
              keyExtractor={item => item.id}
              renderItem={({ item, index }) => <NoteListCard item={item} index={index} />}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </Animated.View>
      )}

      {/* ── STEP 2: PREVIEW + SHARE ── */}
      {step === 'preview' && selected && (
        <Animated.View style={[styles.flex, { transform: [{ translateX: slideAnim }] }]}>

          {/* Header: back ‹  |  note title  |  share ↑  — all icon-only, no words */}
          <View style={styles.previewHeader}>
            <TouchableOpacity onPress={goBack} activeOpacity={0.75} style={styles.circleBtn}>
              <LinearGradient colors={['#2D1B5E', '#1A1230']} style={styles.circleBtnGrad}>
                <Text style={styles.circleBtnBack}>{'‹'}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.previewHeaderMid}>
              <Text style={styles.previewTitleText} numberOfLines={1}>{selected.title}</Text>
              <Text style={styles.previewDateText}>
                {new Date(selected.date).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric',
                })}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleShare}
              disabled={capturing}
              activeOpacity={0.75}
              style={styles.circleBtn}
            >
              <LinearGradient
                colors={capturing ? ['#3D2A6E', '#3D2A6E'] : ['#7C3AED', '#C084FC']}
                style={styles.circleBtnGrad}
              >
                <Text style={styles.circleBtnShare}>{capturing ? '◌' : '↑'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.previewScroll}>

            {/* Theme picker — emoji-dot circles, no text labels */}
            <View style={styles.themeRow}>
              {THEMES.map(t => (
                <TouchableOpacity key={t.id} onPress={() => setTheme(t)} activeOpacity={0.8}>
                  <View style={[
                    styles.themeDotOuter,
                    { borderColor: theme.id === t.id ? t.accent : 'transparent' },
                  ]}>
                    <LinearGradient colors={t.bg} style={styles.themeDotInner}>
                      <Text style={styles.themeDotEmoji}>{t.label}</Text>
                    </LinearGradient>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Preview card */}
            <View style={styles.previewCardWrap}>
              <ShareCard />
            </View>

            {/* Share CTA — circle with arrow, pure icon */}
            <View style={styles.shareCtaRow}>
              <TouchableOpacity onPress={handleShare} disabled={capturing} activeOpacity={0.85}>
                <LinearGradient
                  colors={capturing ? ['#4A3A6A', '#4A3A6A'] : ['#6D28D9', '#A855F7', '#C084FC']}
                  style={styles.shareCtaBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.shareCtaIcon}>{capturing ? '◌' : '↑'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={{ height: 120 }} />
          </ScrollView>
        </Animated.View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },

  // LIST STEP
  listHeader: { paddingTop: 62, paddingHorizontal: 24, paddingBottom: 10 },
  headerTitle: {
    fontFamily: 'Pacifico_400Regular', fontSize: 30, color: '#E8D5FF',
    textShadowColor: '#A855F7', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 16,
  },
  headerSub: {
    fontFamily: 'DancingScript_400Regular', fontSize: 15,
    color: '#8B7AAA', marginTop: 4, fontStyle: 'italic',
  },
  listContent: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 110 },

  noteCard: { marginBottom: 12, borderRadius: 18, overflow: 'hidden' },
  noteCardGrad: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: 18, borderWidth: 1, borderColor: '#2D1B5E55',
  },
  noteAccentBar: { width: 4, alignSelf: 'stretch' },
  noteCardBody: { flex: 1, paddingVertical: 13, paddingHorizontal: 14 },
  noteCardTop: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 5,
  },
  noteMoodRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  noteMoodEmoji: { fontSize: 13 },
  noteMoodLabel: { fontFamily: 'DancingScript_400Regular', fontSize: 13 },
  noteCardDate: { fontFamily: 'DancingScript_400Regular', fontSize: 12, color: '#4A3A6A' },
  noteCardTitle: {
    fontFamily: 'DancingScript_700Bold', fontSize: 18,
    color: '#E8D5FF', lineHeight: 22, marginBottom: 3,
  },
  noteCardPreview: {
    fontFamily: 'DancingScript_400Regular', fontSize: 14,
    color: '#8B7AAA', lineHeight: 20,
  },
  noteChevron: { paddingRight: 16, paddingLeft: 4, justifyContent: 'center' },
  noteChevronText: { fontSize: 30, lineHeight: 34, marginTop: -2 },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyText: {
    fontFamily: 'DancingScript_400Regular', fontSize: 18,
    color: '#8B7AAA', textAlign: 'center', lineHeight: 28,
  },

  // PREVIEW STEP
  previewHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 58 : 46,
    paddingHorizontal: 20, paddingBottom: 14, gap: 12,
  },
  circleBtn: { borderRadius: 22, overflow: 'hidden' },
  circleBtnGrad: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#3D2A6E',
  },
  circleBtnBack: {
    fontSize: 28, color: '#C084FC', lineHeight: 32,
    marginLeft: -3, marginTop: -1,
  },
  circleBtnShare: {
    fontSize: 20, color: '#FFFFFF', fontWeight: '700', marginTop: -1,
  },
  previewHeaderMid: { flex: 1 },
  previewTitleText: {
    fontFamily: 'DancingScript_700Bold', fontSize: 20, color: '#E8D5FF',
  },
  previewDateText: {
    fontFamily: 'DancingScript_400Regular', fontSize: 12, color: '#8B7AAA', marginTop: 1,
  },

  previewScroll: { paddingHorizontal: 20 },

  // Theme dots
  themeRow: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 16, marginBottom: 20, marginTop: 4,
  },
  themeDotOuter: {
    width: 54, height: 54, borderRadius: 27,
    borderWidth: 2.5, overflow: 'hidden',
  },
  themeDotInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  themeDotEmoji: { fontSize: 22 },

  previewCardWrap: {
    borderRadius: 22, overflow: 'hidden',
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45, shadowRadius: 22, elevation: 14,
    marginBottom: 24,
  },

  // Share card (PNG)
  shareCard: { width: '100%', aspectRatio: 0.78, overflow: 'hidden' },
  shareCardInner: { flex: 1, padding: 26 },
  shareHeader: { alignItems: 'center', paddingVertical: 12, borderRadius: 12, marginBottom: 14 },
  shareAppName: { fontFamily: 'Pacifico_400Regular', fontSize: 22, letterSpacing: 1 },
  shareFlourish: { fontFamily: 'DancingScript_400Regular', fontSize: 16, marginTop: 4, letterSpacing: 4 },
  shareMoodBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    alignSelf: 'flex-start', borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5, marginBottom: 10,
  },
  shareMoodEmoji: { fontSize: 15 },
  shareMoodText: { fontFamily: 'DancingScript_400Regular', fontSize: 14 },
  shareDate: { fontFamily: 'DancingScript_400Regular', fontSize: 13, marginBottom: 10 },
  shareDivider: { height: 1, marginVertical: 10, borderRadius: 1 },
  shareTitle: { fontFamily: 'DancingScript_700Bold', fontSize: 26, lineHeight: 34, marginBottom: 10 },
  shareContent: { fontFamily: 'DancingScript_400Regular', fontSize: 17, lineHeight: 30, flex: 1 },
  shareFooterWrap: { marginTop: 12 },
  shareFooter: {
    fontFamily: 'DancingScript_400Regular', fontSize: 13,
    textAlign: 'center', marginTop: 8, letterSpacing: 1,
  },

  // Share CTA
  shareCtaRow: { alignItems: 'center' },
  shareCtaBtn: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#A855F7', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5, shadowRadius: 14, elevation: 10,
  },
  shareCtaIcon: { fontSize: 26, color: '#FFFFFF', fontWeight: '700' },
});
