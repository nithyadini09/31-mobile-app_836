import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export async function setSecureItem(key, value) {
  await SecureStore.setItemAsync(key, JSON.stringify(value));
}

export async function getSecureItem(key) {
  const raw = await SecureStore.getItemAsync(key);
  return raw ? JSON.parse(raw) : null;
}

export async function removeSecureItem(key) {
  await SecureStore.deleteItemAsync(key);
}

export async function setStorageItem(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function getStorageItem(key) {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : null;
}

export async function removeStorageItem(key) {
  await AsyncStorage.removeItem(key);
}
