import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Animated, Dimensions, Modal, ScrollView, Alert,
  RefreshControl, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { Note, MOODS, Mood } from '../../utils/types';
import { getAllNotes, deleteNote, saveNote, formatDate, formatTime } from '../../utils/storage';

const { width } = Dimensions.get('window');
const CARD_W = (width - 48) / 2;

export default function ViewScreen() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Note | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editMood, setEditMood] = useState<Mood>('dreamy');
  const [editSaving, setEditSaving] = useState(false);
  const [editSaved, setEditSaved] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const modalAnim = useRef(new Animated.Value(0)).current;
  const editFadeAnim = useRef(new Animated.Value(0)).current;

  const load = useCallback(async () => {
    setLoading(true);
    fadeAnim.setValue(0);
    const data = await getAllNotes();
    setNotes(data);
    setLoading(false);
    Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openNote = (note: Note) => {
    setSelected(note);
    setIsEditing(false);
    setEditSaved(false);
    modalAnim.setValue(0);
    Animated.spring(modalAnim, { toValue: 1, tension: 60, friction: 8, useNativeDriver: true }).start();
  };

  const animateClose = () => {
    Animated.timing(modalAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      setSelected(null);
      setIsEditing(false);
      setEditSaved(false);
    });
  };

  const closeModal = () => {
    if (isEditing) {
      Alert.alert('Discard changes?', 'Your edits will not be saved.', [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: animateClose },
      ]);
      return;
    }
    animateClose();
  };

  const startEditing = () => {
    if (!selected) return;
    setEditTitle(selected.title);
    setEditContent(selected.content);
    setEditMood(selected.mood);
    setEditSaved(false);
    editFadeAnim.setValue(0);
    setIsEditing(true);
    Animated.timing(editFadeAnim, { toValue: 1, duration: 280, useNativeDriver: true }).start();
  };

  const handleSaveEdit = async () => {
    if (!selected) return;
    if (!editContent.trim()) {
      Alert.alert('Empty page', 'Content cannot be empty 🌸');
      return;
    }
    setEditSaving(true);
    const updated: Note = {
      ...selected,
      title: editTitle.trim() || selected.title,
      content: editContent.trim(),
      mood: editMood,
    };
    await saveNote(updated);
    setSelected(updated);
    setNotes(prev => prev.map(n => (n.id === updated.id ? updated : n)));
    setEditSaving(false);
    setEditSaved(true);
    setTimeout(() => {
      setIsEditing(false);
      setEditSaved(false);
    }, 1500);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete this page?', 'This memory will be gone forever 🌸', [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await deleteNote(id);
          animateClose();
          setNotes(prev => prev.filter(n => n.id !== id));
        },
      },
    ]);
  };

  // ── NOTE CARD ─────────────────────────────────────────────────
  const renderCard = ({ item, index }: { item: Note; index: number }) => {
    const mood = MOODS[item.mood];
    const cardHeight = 165 + (index % 3) * 28;
    return (
      <Animated.View style={[
        styles.cardWrap,
        index % 2 !== 0 && { marginTop: 18 },
        {
          opacity: fadeAnim,
          transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }],
        },
      ]}>
        <TouchableOpacity
          onPress={() => openNote(item)}
          activeOpacity={0.85}
          style={[styles.card, { height: cardHeight, borderTopColor: item.color }]}
        >
          <LinearGradient colors={[item.color + '22', '#16102A']} style={styles.cardGrad}>
            <View style={styles.cardTop}>
              <Text style={styles.moodEmoji}>{mood.emoji}</Text>
              <Text style={[styles.moodText, { color: mood.color }]}>{mood.label}</Text>
            </View>
            <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
            <Text style={styles.cardPreview} numberOfLines={4}>{item.content}</Text>
            <Text style={styles.cardDate}>
              {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // ── RENDER ────────────────────────────────────────────────────
  return (
    <LinearGradient colors={['#0D0A14', '#16102A', '#0D0A14']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Pages</Text>
        <Text style={styles.headerSub}>
          {notes.length} {notes.length === 1 ? 'memory' : 'memories'}
        </Text>
      </View>

      {notes.length === 0 && !loading ? (
        <Animated.View style={[styles.empty, { opacity: fadeAnim }]}>
          <Text style={styles.emptyEmoji}>🌸</Text>
          <Text style={styles.emptyTitle}>Your diary awaits</Text>
          <Text style={styles.emptySub}>{'Write your first page\nand it will bloom here'}</Text>
        </Animated.View>
      ) : (
        <FlatList
          data={notes}
          renderItem={renderCard}
          keyExtractor={item => item.id}
          numColumns={2}
          contentContainerStyle={styles.list}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#C084FC" />
          }
        />
      )}

      {/* ── MODAL ── */}
      <Modal visible={!!selected} transparent animationType="none" onRequestClose={closeModal}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.overlay}
        >
          {/* Backdrop tap-to-close (read mode only) */}
          {!isEditing && (
            <TouchableOpacity
              style={StyleSheet.absoluteFillObject}
              onPress={closeModal}
              activeOpacity={1}
            />
          )}

          <Animated.View style={[styles.modal, {
            transform: [{ translateY: modalAnim.interpolate({ inputRange: [0, 1], outputRange: [700, 0] }) }],
            opacity: modalAnim,
          }]}>
            {selected && (
              <>
                {/* ── COLOURED TOP BAR ── */}
                <LinearGradient
                  colors={[selected.color, selected.color + '88']}
                  style={styles.modalBar}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                >
                  {/* Left: mood badge */}
                  <View style={styles.modalMoodRow}>
                    <Text style={styles.modalMoodEmoji}>
                      {MOODS[isEditing ? editMood : selected.mood].emoji}
                    </Text>
                    <Text style={styles.modalMoodLabel}>
                      {MOODS[isEditing ? editMood : selected.mood].label}
                    </Text>
                  </View>

                  {/* Right: edit pencil + close x */}
                  <View style={styles.modalBarActions}>
                    {!isEditing ? (
                      /* ✏️ Enter edit mode */
                      <TouchableOpacity onPress={startEditing} style={styles.iconCircle} activeOpacity={0.75}>
                        <Text style={styles.iconCircleText}>✏️</Text>
                      </TouchableOpacity>
                    ) : (
                      /* ✓ Save (shown in edit mode) */
                      <TouchableOpacity
                        onPress={handleSaveEdit}
                        disabled={editSaving || editSaved}
                        style={[styles.iconCircle, styles.iconCircleSave]}
                        activeOpacity={0.75}
                      >
                        <Text style={styles.iconCircleSaveText}>
                          {editSaved ? '✓' : editSaving ? '…' : '✓'}
                        </Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity onPress={closeModal} style={styles.iconCircle} activeOpacity={0.75}>
                      <Text style={styles.iconCircleClose}>✕</Text>
                    </TouchableOpacity>
                  </View>
                </LinearGradient>

                {/* ── READ MODE ── */}
                {!isEditing && (
                  <>
                    <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                      <View style={styles.modalPaper}>
                        {Array.from({ length: 20 }).map((_, i) => (
                          <View key={i} style={[styles.ruledLine, { top: 82 + i * 36 }]} />
                        ))}
                        <Text style={styles.modalDateText}>{formatDate(selected.date)}</Text>
                        <Text style={styles.modalTimeText}>{formatTime(selected.date)}</Text>
                        <Text style={styles.modalTitle}>{selected.title}</Text>
                        <View style={styles.modalTitleLine} />
                        <Text style={styles.modalContent}>{selected.content}</Text>
                      </View>
                    </ScrollView>

                    <View style={styles.modalActions}>
                      <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(selected.id)}>
                        <Text style={styles.deleteBtnText}>🗑  Delete this page</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}

                {/* ── EDIT MODE ── */}
                {isEditing && (
                  <Animated.View style={[styles.editWrapper, { opacity: editFadeAnim }]}>
                    <ScrollView
                      style={styles.modalScroll}
                      showsVerticalScrollIndicator={false}
                      keyboardShouldPersistTaps="handled"
                    >
                      <View style={styles.modalPaper}>
                        {/* ruled lines behind everything */}
                        {Array.from({ length: 22 }).map((_, i) => (
                          <View key={i} style={[styles.ruledLine, { top: 82 + i * 36 }]} />
                        ))}

                        {/* Title field */}
                        <Text style={styles.editLabel}>title</Text>
                        <TextInput
                          style={styles.editTitleInput}
                          value={editTitle}
                          onChangeText={setEditTitle}
                          placeholder="page title..."
                          placeholderTextColor="#B39DDBAA"
                          maxLength={60}
                          returnKeyType="next"
                        />
                        <View style={styles.editTitleLine} />

                        {/* Content field */}
                        <Text style={[styles.editLabel, { marginTop: 6 }]}>your words</Text>
                        <TextInput
                          style={styles.editContentInput}
                          value={editContent}
                          onChangeText={setEditContent}
                          placeholder="let your thoughts flow..."
                          placeholderTextColor="#9F7AEAAA"
                          multiline
                          textAlignVertical="top"
                          scrollEnabled={false}
                        />

                        {/* Mood picker */}
                        <Text style={[styles.editLabel, { marginTop: 14 }]}>mood</Text>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          keyboardShouldPersistTaps="handled"
                          style={{ zIndex: 1 }}
                        >
                          {(Object.entries(MOODS) as [Mood, typeof MOODS[Mood]][]).map(([key, mood]) => (
                            <TouchableOpacity
                              key={key}
                              style={[
                                styles.moodChip,
                                editMood === key && {
                                  backgroundColor: mood.color + '28',
                                  borderColor: mood.color,
                                },
                              ]}
                              onPress={() => setEditMood(key)}
                              activeOpacity={0.75}
                            >
                              <Text style={styles.moodChipEmoji}>{mood.emoji}</Text>
                              <Text style={[
                                styles.moodChipLabel,
                                editMood === key && { color: mood.color },
                              ]}>
                                {mood.label}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>

                        <View style={{ height: 60 }} />
                      </View>
                    </ScrollView>

                    {/* Fixed bottom save button */}
                    <View style={styles.saveBar}>
                      <TouchableOpacity
                        onPress={handleSaveEdit}
                        disabled={editSaving || editSaved}
                        activeOpacity={0.85}
                      >
                        <LinearGradient
                          colors={
                            editSaved
                              ? ['#86EFAC', '#4ADE80']
                              : ['#6D28D9', '#A855F7', '#C084FC']
                          }
                          style={styles.saveBarGrad}
                          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        >
                          <Text style={styles.saveBarText}>
                            {editSaved
                              ? '✓  Changes saved'
                              : editSaving
                              ? 'Saving...'
                              : '✓  Save changes'}
                          </Text>
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </Animated.View>
                )}
              </>
            )}
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 62, paddingHorizontal: 20, paddingBottom: 14 },
  headerTitle: {
    fontFamily: 'Pacifico_400Regular', fontSize: 32, color: '#E8D5FF',
    textShadowColor: '#A855F7', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 16,
  },
  headerSub: {
    fontFamily: 'DancingScript_400Regular', fontSize: 15, color: '#8B7AAA', marginTop: 4,
  },
  list: { paddingHorizontal: 16, paddingBottom: 110 },
  row: { gap: 12, marginBottom: 12, alignItems: 'flex-start' },
  cardWrap: { width: CARD_W },
  card: {
    borderRadius: 18, overflow: 'hidden', borderTopWidth: 3,
    shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22, shadowRadius: 12, elevation: 6,
  },
  cardGrad: { flex: 1, padding: 14 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  moodEmoji: { fontSize: 14 },
  moodText: { fontFamily: 'DancingScript_400Regular', fontSize: 12 },
  cardTitle: {
    fontFamily: 'DancingScript_700Bold', fontSize: 17,
    color: '#E8D5FF', lineHeight: 22, marginBottom: 6,
  },
  cardPreview: {
    fontFamily: 'DancingScript_400Regular', fontSize: 14,
    color: '#8B7AAA', lineHeight: 20, flex: 1,
  },
  cardDate: {
    fontFamily: 'DancingScript_400Regular', fontSize: 12, color: '#4A3A6A', marginTop: 8,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  emptyEmoji: { fontSize: 58, marginBottom: 18 },
  emptyTitle: {
    fontFamily: 'Pacifico_400Regular', fontSize: 22, color: '#C4B5E0', marginBottom: 10,
  },
  emptySub: {
    fontFamily: 'DancingScript_400Regular', fontSize: 17,
    color: '#8B7AAA', textAlign: 'center', lineHeight: 26,
  },

  // Modal shell
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.78)' },
  modal: {
    backgroundColor: '#FAF5FF',
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    height: '90%', overflow: 'hidden',
  },

  // Top bar
  modalBar: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20,
  },
  modalMoodRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modalMoodEmoji: { fontSize: 20 },
  modalMoodLabel: {
    fontFamily: 'DancingScript_400Regular', fontSize: 16, color: '#FAF5FF',
  },
  modalBarActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center',
  },
  iconCircleText: { fontSize: 16 },
  iconCircleSave: { backgroundColor: 'rgba(255,255,255,0.38)' },
  iconCircleSaveText: { fontSize: 18, color: '#FAF5FF', fontWeight: '700' },
  iconCircleClose: { color: '#FAF5FF', fontSize: 14, fontWeight: '600' },

  // Read mode paper
  modalScroll: { flex: 1 },
  modalPaper: { padding: 24, paddingBottom: 40, position: 'relative', minHeight: 420 },
  ruledLine: {
    position: 'absolute', left: 24, right: 24, height: 1, backgroundColor: '#E9D8FD',
  },
  modalDateText: {
    fontFamily: 'DancingScript_400Regular', fontSize: 14, color: '#9F7AEA',
    marginBottom: 2, zIndex: 1,
  },
  modalTimeText: {
    fontFamily: 'DancingScript_400Regular', fontSize: 12, color: '#B39DDB',
    marginBottom: 12, zIndex: 1,
  },
  modalTitle: {
    fontFamily: 'DancingScript_700Bold', fontSize: 28,
    color: '#2D1B5E', lineHeight: 36, zIndex: 1,
  },
  modalTitleLine: { height: 1.5, backgroundColor: '#B39DDB', marginVertical: 12, zIndex: 1 },
  modalContent: {
    fontFamily: 'DancingScript_400Regular', fontSize: 20,
    color: '#3D2A6E', lineHeight: 36, zIndex: 1,
  },

  // Edit mode
  editWrapper: { flex: 1 },
  editLabel: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 12, color: '#9F7AEA', letterSpacing: 1.5,
    marginBottom: 4, zIndex: 1,
  },
  editTitleInput: {
    fontFamily: 'DancingScript_700Bold',
    fontSize: 26, color: '#2D1B5E',
    paddingVertical: 2, zIndex: 1,
  },
  editTitleLine: {
    height: 2, backgroundColor: '#C084FC',
    marginBottom: 18, borderRadius: 1, zIndex: 1,
  },
  editContentInput: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 20, color: '#3D2A6E', lineHeight: 36,
    minHeight: 200, paddingVertical: 4, zIndex: 1,
  },
  moodChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1.5,
    borderColor: '#D8C8F0', marginRight: 8,
    backgroundColor: '#F0E8FF',
  },
  moodChipEmoji: { fontSize: 14 },
  moodChipLabel: {
    fontFamily: 'DancingScript_400Regular',
    fontSize: 14, color: '#9F7AEA',
  },

  // Save bar
  saveBar: {
    padding: 14, backgroundColor: '#FAF5FF',
    borderTopWidth: 1, borderTopColor: '#E9D8FD',
  },
  saveBarGrad: { paddingVertical: 16, alignItems: 'center', borderRadius: 16 },
  saveBarText: {
    fontFamily: 'DancingScript_700Bold', fontSize: 19, color: '#FFFFFF',
  },

  // Delete
  modalActions: {
    padding: 16, backgroundColor: '#FAF5FF',
    borderTopWidth: 1, borderTopColor: '#E9D8FD',
  },
  deleteBtn: {
    paddingVertical: 13, borderRadius: 12,
    alignItems: 'center', backgroundColor: '#FEF2F2',
    borderWidth: 1, borderColor: '#FECACA',
  },
  deleteBtnText: { fontFamily: 'DancingScript_400Regular', fontSize: 16, color: '#DC2626' },
});
