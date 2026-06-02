import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
    
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',   // cor da aba selecionada
        tabBarInactiveTintColor: 'black',
        tabBarStyle: { backgroundColor: '#d4d2d2' },
      }}
    >

      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendário',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color} />
          ),
        }}
      />
      
      <Tabs.Screen
        name="notas"
        options={{
          title: 'Notas',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="document-text-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="config"
        options={{
          title: 'Config',
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="sobre"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="privacidade"
        options={{
          href: null,
          headerShown: false,
        }}
      />

      <Tabs.Screen
        name="add"
        options={{
          href: null, // ESCONDE DA TAB
          headerShown: false,
        }}
      />
      
    </Tabs>
  );
}