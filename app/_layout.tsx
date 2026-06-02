import { Stack } from "expo-router";
import { EventosProvider } from '../context/EventosContext';
import { useEffect } from "react";
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import AsyncStorage from '@react-native-async-storage/async-storage';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {  

  useEffect(() => {
    async function prepare() {

      //await Notifications.cancelAllScheduledNotificationsAsync();
      //await AsyncStorage.clear();         

      await new Promise(resolve => setTimeout(resolve, 300));
      await SplashScreen.hideAsync();
    }

    prepare();
  }, []);

  return (
    <EventosProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </EventosProvider>
  );
}