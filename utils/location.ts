import * as Location from 'expo-location';
import { Alert, Linking, NativeModules, Platform } from 'react-native';

const { LocationStatus } = NativeModules;


/**
 * Public function — call this from ANY screen
 */
export async function ensureLocationEnabled(): Promise<boolean> {
    try {
        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!servicesEnabled) {
            Alert.alert(
                'Location Disabled',
                'Please enable location services (GPS) to continue.',
                [
                    {
                        text: 'Settings',
                        onPress: () => Platform.OS === 'ios' ? Linking.openURL('App-Prefs:Privacy&location') : Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS'),
                    },
                    { text: 'Cancel', style: 'cancel' }
                ],
                { cancelable: false }
            );
            return false;
            
        }

        if (Platform.OS === 'android') {
            return await checkAndroidLocation();
        } else {
            return await checkIOSLocation();
        }
    } catch (e) {
        console.log('Location check error', e);
        return false;
    }
}

/**
 * ANDROID: Check GPS enabled
 */
async function checkAndroidLocation(): Promise<boolean> {

    const locationSettings = await Location.getForegroundPermissionsAsync();
    let locationStatus = locationSettings.status;

    if (locationStatus !== 'granted') {
        const { status } = await Location.requestForegroundPermissionsAsync();
        locationStatus = status;
    }
    console.warn('Location permission called Anroid', locationStatus);


    if (locationStatus === 'granted') {
        return true;
    } else {
        Alert.alert(
            'Location Required',
            'This app cannot function without location access.',
            [
                {
                    text: 'Enable Location',
                    onPress: () => Linking.openSettings(),
                },
            ],
            { cancelable: false }
        );
    }

    return false;
}

/**
 * iOS: Cannot directly check GPS ON/OFF without permission APIs
 */
async function checkIOSLocation(): Promise<boolean> {
    const locationSettings = await Location.getForegroundPermissionsAsync();
    let locationStatus = locationSettings.status;

    if (locationStatus !== 'granted') {
        const { status } = await Location.requestForegroundPermissionsAsync();
        locationStatus = status;
    }

    if (locationStatus === 'granted') {
        return true;
    } else {
        Alert.alert(
            'Location Required',
            'Please enable location services to continue.',
            [
                {
                    text: 'Open Settings',
                    onPress: () => Linking.openSettings(),
                },
            ],
            { cancelable: false }
        );
    }

    return false;
}

