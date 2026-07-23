import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  BackHandler,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { ENDPOINTS } from '@/services/api/endpoints';
import { getAccessToken } from '@/services/api/postAPI';
import { selectByKey } from '@/services/sqlitedb/db';
import ArrowLeftIcon from '../../../../components/svg/ArrowLeftIcon';
import DownloadIcon from '../../../../components/svg/DownloadIcon';
import EyeIcon from '../../../../components/svg/EyeIcon';
import FileTextIcon from '../../../../components/svg/FileTextIcon';
import SearchIcon from '../../../../components/svg/SearchIcon';
import { Card } from '../../../../components/ui/card';
import { ToastContainer, useToast } from '../../../../components/ui/toast';
import { useRouter, useLocalSearchParams } from 'expo-router';

/* ================= TYPES ================= */

interface DocumentRecord {
  TALLBASICID?: string;
  DOCUPLOAD1: string;
  DOCUPLOAD1FILENAME?: string;
  fileUri?: string;
}

/* ================= COMPONENT ================= */

export default function DocumentList() {
  const syncCounter = useSyncListener();
  const { user } = useUserContext();
  const { toasts, showToast, removeToast } = useToast();
  const router = useRouter();
  const {
    projectId,
    projectName,
    billNumber,
  } = useLocalSearchParams<{
    projectId?: string;
    projectName?: string;
    billNumber?: string;
  }>();
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');


  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
        return true; // prevent default behavior
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => backHandler.remove();
  }, []);
  /* ================= DOWNLOAD FROM API ================= */

  const downloadFileFromAPI = async (
    documentId: string,
    fileName?: string
  ): Promise<string> => {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Access token missing');
    }

    const cleanFileName =
      fileName
        ?.replace(/[^a-z0-9._-]/gi, '_')
        .split('/')
        .pop()
        ?.split('\\')
        .pop() ?? `document_${Date.now()}`;

    const documentDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
    if (!documentDir) {
      throw new Error('Document directory not available');
    }

    const fileUri = `${documentDir}${cleanFileName}`;

    const url = `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.DOCUMENT_VIEW(
      documentId
    )}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    // Convert response to base64 using FileReader (React Native compatible)
    const blob = await response.blob();
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onloadend = () => {
        const result = reader.result as string;
        // Extract base64 from data URL
        const base64Data = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64Data);
      };
      reader.readAsDataURL(blob);
    });

    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return fileUri;
  };

  /* ================= LOAD METADATA ONLY ================= */

  useEffect(() => {
    const loadDocuments = async (): Promise<void> => {
      try {
        setLoading(true);

        if (!user?.mailid || !user?.rolename) return;

        // Query documents from database - 6 UNION ALL queries, each needs 6 parameters
        const projectFilter = projectId ?? projectName;

        const records = selectByKey('select_bills_documents', [
          // First UNION (DOCUPLOAD1)
          user.mailid, projectFilter, billNumber, user.rolename, user.rolename, user.mailid,
          // Second UNION (DOCUPLOAD2)
          user.mailid, projectFilter, billNumber, user.rolename, user.rolename, user.mailid,
          // Third UNION (DOCUPLOAD3)
          user.mailid, projectFilter, billNumber, user.rolename, user.rolename, user.mailid,
          // Fourth UNION (UPLOADDOC)
          user.mailid, projectFilter, billNumber, user.rolename, user.rolename, user.mailid,
          // Fifth UNION (UPLOADDOC1)
          user.mailid, projectFilter, billNumber, user.rolename, user.rolename, user.mailid,
          // Sixth UNION (UPLOADDOC2)
          user.mailid, projectFilter, billNumber, user.rolename, user.rolename, user.mailid,
        ]) as DocumentRecord[];

        // console.log('records', projectName, billNumber);

        setDocuments(records.filter(r => r.DOCUPLOAD1));
      } catch (error) {
        console.error('Load documents error', error);
      } finally {
        setLoading(false);
      }
    };

    loadDocuments();
  }, [projectId, projectName, billNumber, user?.mailid, user?.rolename]);

  /* ================= FILTER DOCUMENTS ================= */

  const filteredDocuments = useMemo(() => {
    if (!searchQuery.trim()) {
      return documents;
    }

    const query = searchQuery.toLowerCase();
    return documents.filter(doc => {
      const fileName = doc.DOCUPLOAD1FILENAME?.toLowerCase() || '';
      const docId = doc.DOCUPLOAD1?.toLowerCase() || '';
      return fileName.includes(query) || docId.includes(query);
    });
  }, [documents, searchQuery]);

  /* ================= PREVIEW ================= */

  const handleViewDocument = async (doc: DocumentRecord): Promise<void> => {
    try {
      setViewingDocumentId(doc.DOCUPLOAD1);
      const fileUri =
        doc.fileUri ??
        (await downloadFileFromAPI(
          doc.DOCUPLOAD1,
          doc.DOCUPLOAD1FILENAME
        ));

      setDocuments(prev =>
        prev.map(d =>
          d.DOCUPLOAD1 === doc.DOCUPLOAD1
            ? { ...d, fileUri }
            : d
        )
      );

      const fileName = doc.DOCUPLOAD1FILENAME || `Document_${doc.DOCUPLOAD1}`;
      const cleanFileName =
        fileName
          ?.replace(/[^a-z0-9._-]/gi, '_')
          .split('/')
          .pop()
          ?.split('\\')
          .pop() ?? `document_${Date.now()}`;

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const response = await fetch(fileUri);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        const imageObjectUrl = window.URL.createObjectURL(blob);
        router.push({
          pathname: '/(inventory)/(direct-purchase)/image-preview',
          params: {
            imageUri: encodeURIComponent(imageObjectUrl),
            title: encodeURIComponent(cleanFileName),
          },
        });
        return;
      }

      router.push({
        pathname: '/(inventory)/(direct-purchase)/image-preview',
        params: {
          imageUri: encodeURIComponent(fileUri),
          title: encodeURIComponent(cleanFileName),
        },
      });
    } catch (error) {
      console.error('View failed', error);
      showToast('Failed to open document', 'error');
    } finally {
      setViewingDocumentId(null);
    }
  };

  /* ================= DOWNLOAD ================= */

  const handleDownload = async (doc: DocumentRecord): Promise<void> => {
    try {
      setDownloadingId(doc.DOCUPLOAD1);

      const fileName = doc.DOCUPLOAD1FILENAME || `document-${doc.DOCUPLOAD1}`;
      const fileExtension = getFileExtension(fileName) || 'bin';
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension);


      const fileUri =
        doc.fileUri ??
        (await downloadFileFromAPI(
          doc.DOCUPLOAD1,
          doc.DOCUPLOAD1FILENAME
        ));

      setDocuments(prev =>
        prev.map(d =>
          d.DOCUPLOAD1 === doc.DOCUPLOAD1
            ? { ...d, fileUri }
            : d
        )
      );

      if (isImage) {
        // For images, save to MediaLibrary (gallery)
        try {
          const permission = await MediaLibrary.requestPermissionsAsync();
          if (permission.status === 'granted') {
            const asset = await MediaLibrary.createAssetAsync(fileUri);
            await MediaLibrary.createAlbumAsync('Downloads', asset, false);
            showToast('Image saved to gallery!', 'success');
            return;
          } else {
            showToast('Storage permission required to save images', 'error');
            return;
          }
        } catch (mediaError) {
          console.error('Error saving image to gallery:', mediaError);
          showToast('Failed to save image to gallery', 'error');
          return;
        }
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const response = await fetch(fileUri);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        downloadBlobOnWeb(blob, fileName);
        showToast(`File downloaded: ${fileName}`, 'success');
        return;
      }

      // Match GRN flow: for Android non-image files, save to Downloads via SAF.
      if (Platform.OS === 'android') {
        const base64 = await FileSystem.readAsStringAsync(fileUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const mimeType = getMimeTypeByExtension(fileExtension);
        const saved = await saveFileToAndroidDownloads(fileName, mimeType, base64, showToast);
        if (saved) return;
        showToast('Failed to save file in Downloads', 'error');
        return;
      }

      // iOS/native fallback: file remains available in app storage.
      showToast(`File saved in app storage: ${fileName}`, 'success');

    } catch (error) {
      console.error('Download failed', error);
      showToast('Download failed. Please try again', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  /* ================= RENDER ITEM ================= */

  const renderItem = ({
    item,
  }: {
    item: DocumentRecord;
  }) => {
    const fileName = item.DOCUPLOAD1FILENAME ?? '';
    const lowerFileName = fileName.toLowerCase();
    const isImage = isImageFile(fileName);
    const isPdf = lowerFileName.endsWith('.pdf');
    const isXlsx = lowerFileName.endsWith('.xlsx');
    const isCsv = lowerFileName.endsWith('.csv');
    
    return (
      <Card style={styles.card}>
        <View style={styles.row}>
          {isImage && item.fileUri ? (
            <Image source={{ uri: item.fileUri }} style={styles.thumb} />
          ) : (
            <View style={styles.iconBox}>
              {isPdf ? (
                <FileTextIcon width={40} height={40} color="#DC2626" />
              ) : isXlsx ? (
                <FileTextIcon width={40} height={40} color="#16A34A" />
              ) : isCsv ? (
                <FileTextIcon width={40} height={40} color="#2563EB" />
              ) : (
                <FileTextIcon width={40} height={40} color="#6B7280" />
              )}
            </View>
          )}

          <View style={styles.flex1}>
            <Text numberOfLines={2} style={styles.fileName}>
              {item.DOCUPLOAD1FILENAME || `Document ${item.DOCUPLOAD1}`}
            </Text>

            <View style={styles.actions}>
              {isImage ? (
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    viewingDocumentId === item.DOCUPLOAD1 && styles.actionBtnDisabled
                  ]}
                  disabled={viewingDocumentId === item.DOCUPLOAD1}
                  onPress={() => handleViewDocument(item)}
                >
                  <EyeIcon
                    width={16}
                    height={16}
                    color={viewingDocumentId === item.DOCUPLOAD1 ? '#9CA3AF' : '#003366'}
                  />
                </TouchableOpacity>
              ) : isPdf ? (
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    downloadingId === item.DOCUPLOAD1 && styles.actionBtnDisabled
                  ]}
                  disabled={downloadingId === item.DOCUPLOAD1}
                  onPress={() => handleDownload(item)}
                >
                  <DownloadIcon
                    width={16}
                    height={16}
                    color={downloadingId === item.DOCUPLOAD1 ? '#9CA3AF' : '#003366'}
                  />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </View>
      </Card>
    );
  };

  /* ================= UI ================= */

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeftIcon width={24} height={24} color="#FFF" />
        </TouchableOpacity>

        <View style={styles.flex1}>
          <Text style={styles.headerTitle}>Documents</Text>
          <Text style={styles.headerSub}>
            {searchQuery.trim() ? `${filteredDocuments.length} of ${documents.length}` : filteredDocuments.length} files
          </Text>
        </View>

        <FileTextIcon width={24} height={24} color="#FFF" />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <SearchIcon width={20} height={20} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search documents..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Text style={styles.clearButtonText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={filteredDocuments}
        keyExtractor={item => item.DOCUPLOAD1}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>
              {searchQuery.trim() ? 'No documents found matching your search' : 'No documents found'}
            </Text>
          ) : null
        }
      />

      {/* Toast Container */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#004080',
    gap: 12,
  },
  headerTitle: { color: '#FFF', fontSize: 20, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.75)' },
  flex1: { flex: 1 },

  list: { padding: 8 },
  card: { padding: 14, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 12 },

  thumb: { width: 60, height: 60, borderRadius: 8 },
  iconBox: {
    width: 60,
    height: 60,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  fileName: { fontSize: 14, fontWeight: '500', color: '#1F2937' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 10 },

  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FFF',
  },
  actionText: { fontSize: 12 },
  actionBtnDisabled: {
    opacity: 0.5,
  },
  photoViewButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFF',
  },

  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    color: '#6B7280',
  },
  searchContainer: {
    paddingHorizontal: 8,
    paddingVertical: 10,
    backgroundColor: '#F9FAFB',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    padding: 0,
    height: 44,
    textAlignVertical: 'center',
  },
  clearButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '600',
  },
});