import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, SafeAreaView,
  ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Task = {
  id: string;
  title: string;
  details: string;
  category: 'Study' | 'Work' | 'Personal';
  dueDate: string;
  completed: boolean;
  createdAt: number;
};

type Screen = 'home' | 'add' | 'insights';
const STORAGE_KEY = '@taskflow/tasks-v1';

const COLORS = {
  background: '#F4F7FB', surface: '#FFFFFF', primary: '#3659E3',
  text: '#172033', muted: '#69758B', border: '#E2E8F2',
  success: '#16845B', danger: '#C43D4B', paleBlue: '#EAF0FF'
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function Field({ label, value, onChangeText, placeholder, multiline, error, keyboardType }:
  { label: string; value: string; onChangeText: (v: string) => void; placeholder: string;
    multiline?: boolean; error?: string; keyboardType?: 'default' | 'numeric' }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9AA5B7"
        multiline={multiline}
        keyboardType={keyboardType || 'default'}
        style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
        textAlignVertical={multiline ? 'top' : 'center'}
        accessibilityLabel={label}
      />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

function PrimaryButton({ title, onPress, disabled }:
  { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <TouchableOpacity accessibilityRole="button" onPress={onPress}
      disabled={disabled} style={[styles.primaryButton, disabled && { opacity: 0.55 }]}>
      <Text style={styles.primaryButtonText}>{title}</Text>
    </TouchableOpacity>
  );
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [screen, setScreen] = useState<Screen>('home');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | 'Open' | 'Done'>('All');
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<Task['category']>('Study');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState<{title?: string; dueDate?: string}>({});

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setTasks(JSON.parse(stored) as Task[]);
      } catch {
        Alert.alert('Storage issue', 'Saved tasks could not be loaded. You can still use the app.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loading) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)).catch(() => {
        Alert.alert('Save issue', 'Your latest changes could not be saved on this device.');
      });
    }
  }, [tasks, loading]);

  const visibleTasks = useMemo(() => tasks.filter(task => {
    const matchesSearch = `${task.title} ${task.details} ${task.category}`
      .toLowerCase().includes(search.toLowerCase().trim());
    const matchesFilter = filter === 'All' || (filter === 'Open' && !task.completed) ||
      (filter === 'Done' && task.completed);
    return matchesSearch && matchesFilter;
  }), [tasks, search, filter]);

  const completedCount = tasks.filter(t => t.completed).length;
  const openCount = tasks.length - completedCount;

  function resetForm() {
    setTitle(''); setDetails(''); setCategory('Study'); setDueDate(''); setErrors({});
  }

  function validateForm() {
    const next: typeof errors = {};
    if (!title.trim()) next.title = 'Please enter a task title.';
    else if (title.trim().length < 3) next.title = 'Title must be at least 3 characters.';
    if (dueDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) {
      next.dueDate = 'Use YYYY-MM-DD format, or leave it blank.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function saveTask() {
    if (!validateForm()) return;
    const newTask: Task = {
      id: makeId(), title: title.trim(), details: details.trim(), category,
      dueDate: dueDate.trim(), completed: false, createdAt: Date.now()
    };
    setTasks(current => [newTask, ...current]);
    resetForm();
    setScreen('home');
  }

  function toggleTask(id: string) {
    setTasks(current => current.map(task =>
      task.id === id ? { ...task, completed: !task.completed } : task
    ));
  }

  function deleteTask(id: string) {
    const remove = () => setTasks(current => current.filter(task => task.id !== id));
    if (Platform.OS === 'web') {
      // Web uses a direct delete action to avoid platform-specific Alert buttons.
      remove();
    } else {
      Alert.alert('Delete task?', 'This task will be removed from your list.', [
        { text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: remove }
      ]);
    }
  }

  function renderHome() {
    return (
      <>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>YOUR PERSONAL WORKSPACE</Text>
          <Text style={styles.heroTitle}>Make today{'\n'}count.</Text>
          <Text style={styles.heroSub}>Keep your tasks clear and your progress moving.</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}><Text style={styles.statNumber}>{tasks.length}</Text><Text style={styles.statLabel}>Total</Text></View>
            <View style={styles.statBox}><Text style={styles.statNumber}>{openCount}</Text><Text style={styles.statLabel}>Open</Text></View>
            <View style={styles.statBox}><Text style={styles.statNumber}>{completedCount}</Text><Text style={styles.statLabel}>Completed</Text></View>
          </View>
        </View>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>My tasks</Text>
          <TouchableOpacity onPress={() => { resetForm(); setScreen('add'); }} style={styles.smallAdd}>
            <Text style={styles.smallAddText}>＋ Add task</Text>
          </TouchableOpacity>
        </View>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search tasks or categories…"
          placeholderTextColor="#9AA5B7" style={styles.searchInput} accessibilityLabel="Search tasks" />
        <View style={styles.filterRow}>
          {(['All', 'Open', 'Done'] as const).map(item => (
            <TouchableOpacity key={item} onPress={() => setFilter(item)}
              style={[styles.filterChip, filter === item && styles.filterActive]}>
              <Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {visibleTasks.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>✦</Text>
            <Text style={styles.emptyTitle}>{tasks.length ? 'No matching tasks' : 'A fresh start'}</Text>
            <Text style={styles.emptyText}>{tasks.length ? 'Try a different search or filter.' : 'Add your first task and it will appear here.'}</Text>
            {!tasks.length && <PrimaryButton title="＋ Create a task" onPress={() => setScreen('add')} />}
          </View>
        ) : visibleTasks.map(task => (
          <View key={task.id} style={styles.taskCard}>
            <TouchableOpacity onPress={() => toggleTask(task.id)} style={[styles.checkCircle, task.completed && styles.checkedCircle]}>
              <Text style={styles.checkText}>{task.completed ? '✓' : ''}</Text>
            </TouchableOpacity>
            <View style={styles.taskContent}>
              <Text style={[styles.taskTitle, task.completed && styles.completedTitle]}>{task.title}</Text>
              {!!task.details && <Text style={styles.taskDetails} numberOfLines={2}>{task.details}</Text>}
              <View style={styles.taskMeta}>
                <Text style={styles.categoryTag}>{task.category}</Text>
                {!!task.dueDate && <Text style={styles.dueText}>Due {task.dueDate}</Text>}
              </View>
            </View>
            <TouchableOpacity onPress={() => deleteTask(task.id)} accessibilityLabel={`Delete ${task.title}`} style={styles.deleteButton}>
              <Text style={styles.deleteText}>×</Text>
            </TouchableOpacity>
          </View>
        ))}
      </>
    );
  }

  function renderAdd() {
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={styles.sectionTitle}>Create a task</Text>
        <Text style={styles.pageSub}>Add the details. We’ll keep it saved on this device.</Text>
        <Field label="Task title *" value={title} onChangeText={setTitle} placeholder="e.g. Finish assignment" error={errors.title} />
        <Field label="Description" value={details} onChangeText={setDetails} placeholder="Add a few details (optional)" multiline />
        <Text style={styles.fieldLabel}>Category</Text>
        <View style={styles.categoryRow}>
          {(['Study', 'Work', 'Personal'] as const).map(item => (
            <TouchableOpacity key={item} onPress={() => setCategory(item)}
              style={[styles.categoryChoice, category === item && styles.categorySelected]}>
              <Text style={[styles.categoryChoiceText, category === item && styles.categorySelectedText]}>{item}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Field label="Due date (optional)" value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" error={errors.dueDate} />
        <PrimaryButton title="Save task" onPress={saveTask} />
        <TouchableOpacity onPress={() => { resetForm(); setScreen('home'); }} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    );
  }

  function renderInsights() {
    const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
    const categoryCounts = (['Study', 'Work', 'Personal'] as const).map(name => ({
      name, count: tasks.filter(t => t.category === name).length
    }));
    return (
      <>
        <Text style={styles.sectionTitle}>Your progress</Text>
        <Text style={styles.pageSub}>A quick look at your task activity.</Text>
        <View style={styles.progressCard}>
          <Text style={styles.progressPercent}>{progress}%</Text>
          <Text style={styles.progressLabel}>completed</Text>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View>
          <Text style={styles.progressCaption}>{completedCount} of {tasks.length} tasks completed</Text>
        </View>
        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>By category</Text>
        {categoryCounts.map(item => (
          <View key={item.name} style={styles.categoryStat}>
            <Text style={styles.categoryStatName}>{item.name}</Text>
            <Text style={styles.categoryStatCount}>{item.count}</Text>
          </View>
        ))}
        <Text style={styles.insightFootnote}>Your numbers update automatically whenever you add, complete, or delete a task.</Text>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <View style={styles.topBar}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>T</Text></View>
        <View><Text style={styles.brand}>TaskFlow</Text><Text style={styles.brandCaption}>Interactive task manager</Text></View>
        <View style={{ flex: 1 }} />
        <View style={styles.avatar}><Text style={styles.avatarText}>Y</Text></View>
      </View>
      {loading ? <View style={styles.loading}><ActivityIndicator size="large" color={COLORS.primary} /><Text style={styles.loadingText}>Loading your tasks…</Text></View> :
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {screen === 'home' ? renderHome() : screen === 'add' ? renderAdd() : renderInsights()}
        </ScrollView>}
      <View style={styles.bottomNav}>
        {([
          { key: 'home' as Screen, icon: '⌂', label: 'Home' },
          { key: 'add' as Screen, icon: '＋', label: 'Add' },
          { key: 'insights' as Screen, icon: '▥', label: 'Progress' }
        ]).map(item => (
          <TouchableOpacity key={item.key} onPress={() => setScreen(item.key)} style={styles.navItem}>
            <Text style={[styles.navIcon, screen === item.key && styles.navSelected]}>{item.icon}</Text>
            <Text style={[styles.navLabel, screen === item.key && styles.navSelected]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14 },
  brandMark: { width: 40, height: 40, borderRadius: 13, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  brandMarkText: { color: '#fff', fontWeight: '800', fontSize: 20 },
  brand: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  brandCaption: { color: COLORS.muted, fontSize: 11, marginTop: 1 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#DDE5FF', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: COLORS.primary, fontWeight: '800' },
  content: { paddingHorizontal: 20, paddingBottom: 30 },
  hero: { backgroundColor: COLORS.primary, borderRadius: 24, padding: 22, marginBottom: 25 },
  eyebrow: { color: '#C8D5FF', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  heroTitle: { color: '#FFFFFF', fontSize: 35, lineHeight: 39, fontWeight: '800', marginTop: 10 },
  heroSub: { color: '#E1E8FF', fontSize: 13, lineHeight: 19, marginTop: 9, maxWidth: 250 },
  statsRow: { flexDirection: 'row', marginTop: 23, gap: 9 },
  statBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 13, padding: 12 },
  statNumber: { color: '#FFFFFF', fontSize: 21, fontWeight: '800' },
  statLabel: { color: '#DCE5FF', fontSize: 11, marginTop: 3 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13 },
  sectionTitle: { color: COLORS.text, fontSize: 23, fontWeight: '800' },
  smallAdd: { backgroundColor: COLORS.paleBlue, paddingVertical: 9, paddingHorizontal: 13, borderRadius: 11 },
  smallAddText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  searchInput: { backgroundColor: COLORS.surface, borderColor: COLORS.border, borderWidth: 1, borderRadius: 13, paddingHorizontal: 15, height: 48, color: COLORS.text },
  filterRow: { flexDirection: 'row', gap: 8, marginTop: 13, marginBottom: 15 },
  filterChip: { borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: COLORS.surface },
  filterActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: '#FFFFFF' },
  taskCard: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  checkCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#BBC6D9', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkedCircle: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  checkText: { color: '#FFFFFF', fontWeight: '900', fontSize: 13 },
  taskContent: { flex: 1, marginLeft: 11 },
  taskTitle: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  completedTitle: { color: COLORS.muted, textDecorationLine: 'line-through' },
  taskDetails: { color: COLORS.muted, fontSize: 12, lineHeight: 17, marginTop: 5 },
  taskMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 9 },
  categoryTag: { color: COLORS.primary, backgroundColor: COLORS.paleBlue, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, fontSize: 10, fontWeight: '700' },
  dueText: { color: COLORS.muted, fontSize: 10 },
  deleteButton: { paddingHorizontal: 5, paddingVertical: 0 },
  deleteText: { color: '#9AA5B7', fontSize: 23, lineHeight: 23 },
  emptyBox: { backgroundColor: COLORS.surface, borderRadius: 18, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  emptyIcon: { color: COLORS.primary, fontSize: 27 },
  emptyTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800', marginTop: 8 },
  emptyText: { color: COLORS.muted, fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: 6, marginBottom: 15 },
  pageSub: { color: COLORS.muted, fontSize: 13, marginTop: 7, marginBottom: 23 },
  fieldWrap: { marginBottom: 17 },
  fieldLabel: { color: COLORS.text, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  input: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, paddingHorizontal: 14, minHeight: 48, color: COLORS.text, fontSize: 14 },
  multiline: { minHeight: 95, paddingTop: 13 },
  inputError: { borderColor: COLORS.danger },
  errorText: { color: COLORS.danger, fontSize: 11, marginTop: 5 },
  categoryRow: { flexDirection: 'row', gap: 8, marginBottom: 20, marginTop: 1 },
  categoryChoice: { flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: 11, paddingVertical: 12, alignItems: 'center', backgroundColor: COLORS.surface },
  categorySelected: { backgroundColor: COLORS.paleBlue, borderColor: COLORS.primary },
  categoryChoiceText: { color: COLORS.muted, fontSize: 12, fontWeight: '700' },
  categorySelectedText: { color: COLORS.primary },
  primaryButton: { backgroundColor: COLORS.primary, borderRadius: 13, paddingVertical: 15, alignItems: 'center', marginTop: 7 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  cancelButton: { paddingVertical: 14, alignItems: 'center' },
  cancelText: { color: COLORS.muted, fontSize: 13, fontWeight: '700' },
  progressCard: { backgroundColor: COLORS.surface, borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, padding: 22, marginTop: 20 },
  progressPercent: { color: COLORS.primary, fontSize: 42, fontWeight: '900' },
  progressLabel: { color: COLORS.muted, fontSize: 12, marginTop: -3 },
  progressTrack: { height: 10, borderRadius: 5, backgroundColor: '#E8EDF6', marginTop: 22, overflow: 'hidden' },
  progressFill: { height: 10, borderRadius: 5, backgroundColor: COLORS.success },
  progressCaption: { color: COLORS.muted, fontSize: 12, marginTop: 11 },
  categoryStat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, padding: 15, borderRadius: 13, marginTop: 9 },
  categoryStatName: { color: COLORS.text, fontSize: 13, fontWeight: '700' },
  categoryStatCount: { color: COLORS.primary, fontSize: 15, fontWeight: '800' },
  insightFootnote: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 17 },
  bottomNav: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 22 : 12, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border },
  navItem: { alignItems: 'center', minWidth: 65 },
  navIcon: { color: COLORS.muted, fontSize: 20, fontWeight: '700' },
  navLabel: { color: COLORS.muted, fontSize: 10, marginTop: 3, fontWeight: '600' },
  navSelected: { color: COLORS.primary },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: COLORS.muted, marginTop: 12, fontSize: 13 }
});
