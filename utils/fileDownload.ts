import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

const DOWNLOADS_DIRECTORY_URI_KEY = 'direct_stock_downloads_directory_uri';

export const getFileExtension = (fileName: string | undefined | null): string => {
  if (!fileName) return '';
  const parts = fileName.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
};

export const isImageFile = (fileName: string | undefined | null): boolean => {
  const fileExtension = getFileExtension(fileName);
  return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'heic', 'heif'].includes(fileExtension);
};

export const downloadBlobOnWeb = (blob: Blob, fileName: string) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(objectUrl);
};

export const getMimeTypeByExtension = (extension: string): string => {
  const ext = extension.toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bmp') return 'image/bmp';
  if (ext === 'heic' || ext === 'heif') return 'image/heic';
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (ext === 'xls') return 'application/vnd.ms-excel';
  if (ext === 'csv') return 'text/csv';
  if (ext === 'doc') return 'application/msword';
  if (ext === 'docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return 'application/octet-stream';
};

const iosUtiForImageExtension = (ext: string): string | undefined => {
  const e = ext.toLowerCase();
  if (e === 'png') return 'public.png';
  if (e === 'gif') return 'com.compuserve.gif';
  if (e === 'webp') return 'public.webp';
  if (e === 'heic' || e === 'heif') return 'public.heic';
  if (['jpg', 'jpeg', 'bmp'].includes(e)) return 'public.jpeg';
  return undefined;
};

/**
 * Saves the image at `uri` (file://, http(s), or web blob: URL) for the user:
 * web — browser download; Android — SAF / Downloads helper; iOS — share sheet (Save to Files / Photos).
 */
export const downloadImageFromUri = async (
  uri: string,
  preferredFileName: string,
  onFeedback: (message: string, type?: 'success' | 'error') => void
): Promise<void> => {
  const sanitized =
    preferredFileName
      ?.replace(/[^a-z0-9._-]/gi, '_')
      .split('/')
      .pop()
      ?.split('\\')
      .pop()
      ?.trim() || '';
  const baseName = sanitized || `image_${Date.now()}`;
  const ext = getFileExtension(baseName) || 'jpg';
  const fileName = getFileExtension(baseName) ? baseName : `${baseName}.${ext}`;
  const mimeType = getMimeTypeByExtension(ext);

  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const res = await fetch(uri);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      downloadBlobOnWeb(blob, fileName);
      onFeedback(`Download started: ${fileName}`, 'success');
      return;
    }

    let localUri = uri;
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
      const dir = FileSystem.cacheDirectory;
      if (!dir) throw new Error('Cache directory not available');
      const target = `${dir}preview_dl_${Date.now()}.${ext}`;
      const { uri: downloaded } = await FileSystem.downloadAsync(uri, target);
      localUri = downloaded;
    }

    if (Platform.OS === 'android') {
      const base64 = await FileSystem.readAsStringAsync(localUri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      await saveFileToAndroidDownloads(fileName, mimeType, base64, onFeedback);
      return;
    }

    if (Platform.OS === 'ios') {
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        onFeedback('Sharing is not available on this device.', 'error');
        return;
      }
      await Sharing.shareAsync(localUri, {
        mimeType,
        UTI: iosUtiForImageExtension(ext),
      });
      onFeedback('Use "Save to Files" or Photos from the share sheet.', 'success');
      return;
    }

    onFeedback('Download is not supported on this platform.', 'error');
  } catch (e) {
    console.error('downloadImageFromUri', e);
    onFeedback('Could not download the image.', 'error');
  }
};

export const saveFileToAndroidDownloads = async (
  fileName: string,
  mimeType: string,
  base64: string,
  showToast: (message: string, type?: 'success' | 'error') => void
) => {
  let targetDirectoryUri = await AsyncStorage.getItem(DOWNLOADS_DIRECTORY_URI_KEY);

  const writeFileToDirectory = async (directoryUri: string) => {
    const outputUri = await FileSystem.StorageAccessFramework.createFileAsync(
      directoryUri,
      fileName,
      mimeType
    );

    await FileSystem.writeAsStringAsync(outputUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
  };

  try {
    if (targetDirectoryUri) {
      await writeFileToDirectory(targetDirectoryUri);
      showToast(`File downloaded: ${fileName}`, 'success');
      return true;
    }
  } catch {
    targetDirectoryUri = null;
    await AsyncStorage.removeItem(DOWNLOADS_DIRECTORY_URI_KEY);
  }

  const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
  if (!permissions.granted || !permissions.directoryUri) {
    showToast('Storage permission denied. Unable to save file.', 'error');
    return false;
  }

  await AsyncStorage.setItem(DOWNLOADS_DIRECTORY_URI_KEY, permissions.directoryUri);
  await writeFileToDirectory(permissions.directoryUri);
  showToast(`File downloaded: ${fileName}`, 'success');
  return true;
};
