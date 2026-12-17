import { NavigationContainer } from '@react-navigation/native';
import { useFonts } from "expo-font";
import {
  IBMPlexSans_700Bold,
  IBMPlexSans_500Medium,
  IBMPlexSans_400Regular,
  IBMPlexSans_300Light
} from "@expo-google-fonts/ibm-plex-sans";
import { PortalProvider } from '@gorhom/portal';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BleCommandProvider } from './Providers/BleCommandProvider';
import { BleMonitorProvider } from './Providers/BleMonitorProvider';
import { BleConnectionProvider } from './Providers/BleConnectionProvider';
import { ThemeProvider } from './Providers/ThemeProvider';
import { AppNavigator } from './Navigation';
import { OTAUpdateProvider } from './Providers/OTAUpdateProvider';
import { CustomButtonFrequencyStore, ThemeStore } from './Storage';
import { ThemedSplash, splashBackgroundByTheme } from './Components';

SplashScreen.preventAutoHideAsync();

const isIOS = Platform.OS === "ios";
const initialThemeName = ThemeStore.getStoredTheme();

export default function App() {

  const [loaded, error] = useFonts({
    IBMPlexSans_300Light,
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_700Bold,
  });

  const [splashHidden, setSplashHidden] = useState(!isIOS);

  useEffect(() => {
    // Decay frequencies on app startup (so that over time, if a new button action is used, it appears higher)
    CustomButtonFrequencyStore.decay();
  }, []);

  // iOS splash is static, so the ThemedSplash overlay hides it once it is on screen.
  // Android already shows the themed splash natively, so just hide it when fonts load.
  const handleOverlayLayout = useCallback(() => {
    SplashScreen.hideAsync().catch(() => { });
  }, []);

  useEffect(() => {
    if (!isIOS && loaded) {
      SplashScreen.hideAsync().catch(() => { });
    }
  }, [loaded]);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: splashBackgroundByTheme[initialThemeName] }}>
        {loaded && (
          <NavigationContainer>
            <BleMonitorProvider>
              <BleConnectionProvider>
                <BleCommandProvider>
                  <OTAUpdateProvider>
                    <ThemeProvider>
                      <GestureHandlerRootView style={{ flex: 1 }}>
                        <PortalProvider>
                          <AppNavigator />
                        </PortalProvider>
                      </GestureHandlerRootView>
                    </ThemeProvider>
                  </OTAUpdateProvider>
                </BleCommandProvider>
              </BleConnectionProvider>
            </BleMonitorProvider>
          </NavigationContainer>
        )}
        {isIOS && !splashHidden && (
          <ThemedSplash
            themeName={initialThemeName}
            contentReady={loaded}
            onLayout={handleOverlayLayout}
            onHidden={() => setSplashHidden(true)}
          />
        )}
      </View>
    </SafeAreaProvider>
  );
}
