import { ImagePreviewContent } from '@/components/ui/image-preview-modal';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';

function decodeParam(value: string | string[] | undefined): string {
  if (value == null) return '';
  const raw = Array.isArray(value) ? value[0] : value;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export default function ImagePreviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ imageUri?: string; title?: string }>();

  const imageUri = useMemo(() => decodeParam(params.imageUri), [params.imageUri]);
  const title = useMemo(() => decodeParam(params.title), [params.title]);

  return (
    <ImagePreviewContent
      imageUri={imageUri}
      title={title || undefined}
      onClose={() => router.back()}
    />
  );
}
