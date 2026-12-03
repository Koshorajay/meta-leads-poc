import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { FlatList, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { io } from 'socket.io-client';

const SERVER_URL = process.env.EXPO_PUBLIC_SERVER_URL?.replace(/\/$/, '');

function LeadCard({ lead }) {
  const time = new Date(lead.createdAt).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <View style={styles.card}>
      <Text style={styles.name}>{lead.name || 'New lead'}</Text>
      {lead.email ? <Text style={styles.small}>{lead.email}</Text> : null}
      {lead.phone ? <Text style={styles.small}>{lead.phone}</Text> : null}
      <Text style={styles.small}>{time}</Text>
    </View>
  );
}

export default function App() {
  const [leads, setLeads] = useState([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!SERVER_URL) return undefined;

    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('leads:initial', items => setLeads(items));
    socket.on('lead:new', lead => {
      setLeads(prev => prev.some(item => item.id === lead.id) ? prev : [lead, ...prev]);
    });

    return () => socket.disconnect();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={{ fontSize: 24, fontWeight: '700', color: '#162B40' }}>Leads</Text>
        <Text style={[styles.small, { color: connected ? '#168C78' : '#8391A0' }]}>
          {connected ? 'Live' : 'Offline'}
        </Text>
      </View>

      <FlatList
        data={leads}
        keyExtractor={lead => lead.id}
        renderItem={({ item }) => <LeadCard lead={item} />}
        ListEmptyComponent={<Text style={styles.small}>Waiting for leads…</Text>}
        contentContainerStyle={{ padding: 16, flexGrow: 1 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  card: { backgroundColor: '#FFFFFF', padding: 16, marginBottom: 10 },
  name: { color: '#162B40', fontSize: 16, fontWeight: '700', marginBottom: 5 },
  small: { color: '#8391A0', fontSize: 13, marginTop: 4 },
});
