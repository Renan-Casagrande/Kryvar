import { Stack } from "expo-router";
import { EventosProvider } from '../context/EventosContext';

export default function RootLayout() {
  return (
    <EventosProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </EventosProvider>
  );
}
