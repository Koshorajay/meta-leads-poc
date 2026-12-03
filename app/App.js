import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { io } from 'socket.io-client';

const SERVER_URL = process.env.EXPO_PUBLIC_SERVER_URL?.replace(/\/$/, '');

function mergeLeads(incoming, current) {
  const byId = new Map([...incoming, ...current].map(lead => [lead.id, lead]));
  return [...byId.values()]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 50);
}

function LeadCard({ lead }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.leadName}>{lead.name || 'New lead'}</Text>
        <Text style={styles.time}>
          {new Date(lead.createdAt).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          })}
        </Text>
      </View>
      {lead.email ? <Text style={styles.detail}>{lead.email}</Text> : null}
      {lead.phone ? <Text style={styles.detail}>{lead.phone}</Text> : null}
      <Text style={styles.leadId}>Lead ID · {lead.id}</Text>
    </View>
  );
}

export default function App() {
  const [leads, setLeads] = useState([]);
  const [connection, setConnection] = useState('connecting');

  useEffect(() => {
    if (!SERVER_URL) {
      setConnection('configure');
      return undefined;
    }

    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => setConnection('live'));
    socket.on('disconnect', () => setConnection('reconnecting'));
    socket.on('connect_error', () => setConnection('reconnecting'));
    socket.on('leads:initial', items => setLeads(current => mergeLeads(items, current)));
    socket.on('lead:new', lead => setLeads(current => mergeLeads([lead], current)));

    return () => socket.disconnect();
  }, []);

  const statusText = {
    connecting: 'Connecting',
    live: 'LIVE',
    reconnecting: 'Reconnecting',
    configure: 'Add server URL',
  }[connection];

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.eyebrow}>META LEAD ADS</Text>
        <Text style={styles.title}>New leads</Text>
        <Text style={styles.subtitle}>Updates arrive here as they come in.</Text>
        <View style={styles.headerBottom}>
          <View style={[styles.dot, connection === 'live' && styles.dotLive]} />
          <Text style={styles.status}>{statusText}</Text>
          <Text style={styles.count}>{leads.length} received</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {leads.length ? (
          leads.map(lead => <LeadCard key={lead.id} lead={lead} />)
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyMark}>↗</Text>
            <Text style={styles.emptyTitle}>Ready for a test lead</Text>
            <Text style={styles.emptyCopy}>
              Keep this screen open, then submit a lead in Meta’s Lead Ads Testing Tool.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FA' },
  header: {
    backgroundColor: '#10263D',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  eyebrow: { color: '#8ADBCB', fontSize: 11, fontWeight: '700', letterSpacing: 1.6 },
  title: { color: '#FFFFFF', fontSize: 32, fontWeight: '700', marginTop: 8 },
  subtitle: { color: '#BDCAD6', fontSize: 14, marginTop: 5 },
  headerBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 22 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#F2B75C', marginRight: 8 },
  dotLive: { backgroundColor: '#55D6B2' },
  status: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.7 },
  count: { color: '#BDCAD6', fontSize: 12, marginLeft: 'auto' },
  list: { padding: 18, paddingBottom: 32, flexGrow: 1 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 17,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E6EBF0',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  leadName: { color: '#162B40', fontSize: 16, fontWeight: '700', flexShrink: 1 },
  time: { color: '#8391A0', fontSize: 12, marginLeft: 12 },
  detail: { color: '#526578', fontSize: 14, marginTop: 4 },
  leadId: { color: '#98A5B2', fontSize: 11, marginTop: 12 },
  empty: { flex: 1, minHeight: 280, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  emptyMark: { color: '#168C78', backgroundColor: '#DDF5EF', overflow: 'hidden', borderRadius: 28, paddingHorizontal: 15, paddingVertical: 7, fontSize: 28 },
  emptyTitle: { color: '#162B40', fontWeight: '700', fontSize: 17, marginTop: 18 },
  emptyCopy: { color: '#718092', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 7 },
});

