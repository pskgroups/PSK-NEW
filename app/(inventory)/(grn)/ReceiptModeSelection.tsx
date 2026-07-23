import ArrowLeftIcon from '@/components/svg/ArrowLeftIcon';
import ChevronRightIcon from '@/components/svg/ChevronRightIcon';
import MailIcon from '@/components/svg/MailIcon';
import TruckIcon from '@/components/svg/TruckIcon';
import UserIcon from '@/components/svg/UserIcon';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ReceiptModeSelectionProps {
  onBack: () => void;
  onSelectCourier: () => void;
  onSelectNonVehicle: () => void;
  onSelectBikePickup: () => void;
}

export default function ReceiptModeSelection({
  onBack,
  onSelectCourier,
  onSelectNonVehicle,
  onSelectBikePickup
}: ReceiptModeSelectionProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.7}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Receipt Mode Selection</Text>
            <Text style={styles.headerSubtitle}>Choose your receipt method</Text>
          </View>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Select Receipt Mode</Text>
          <Text style={styles.infoText}>
            Choose the appropriate mode based on how materials are received at site.
          </Text>
        </View>

        {/* Courier Receipt Card */}
        <TouchableOpacity
          onPress={onSelectCourier}
          style={[styles.modeCard, styles.modeCardPurple]}
          activeOpacity={0.7}
        >
          <View style={styles.modeCardContent}>
            <View style={[styles.iconContainer, styles.iconContainerPurple]}>
              <MailIcon width={32} height={32} color="#7C3AED" />
            </View>
            <View style={styles.modeCardText}>
              <View style={styles.modeCardHeader}>
                <Text style={styles.modeCardTitle}>Courier Receipt</Text>
                <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
              </View>
              <Text style={styles.modeCardDescription}>
                For materials received through courier services like BlueDart, DTDC, FedEx, DHL, India Post, etc.
              </Text>
              <View style={styles.tagContainer}>
                <View style={[styles.tag, styles.tagPurple]}>
                  <Text style={[styles.tagText, styles.tagTextPurple]}>Tracking Number</Text>
                </View>
                <View style={[styles.tag, styles.tagPurple]}>
                  <Text style={[styles.tagText, styles.tagTextPurple]}>AWB Number</Text>
                </View>
                <View style={[styles.tag, styles.tagPurple]}>
                  <Text style={[styles.tagText, styles.tagTextPurple]}>Consignment No.</Text>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Non-Vehicle / Hand Delivery Card */}
        <TouchableOpacity
          onPress={onSelectNonVehicle}
          style={[styles.modeCard, styles.modeCardTeal]}
          activeOpacity={0.7}
        >
          <View style={styles.modeCardContent}>
            <View style={[styles.iconContainer, styles.iconContainerTeal]}>
              <UserIcon width={32} height={32} color="#14B8A6" />
            </View>
            <View style={styles.modeCardText}>
              <View style={styles.modeCardHeader}>
                <Text style={styles.modeCardTitle}>Walk-in / Hand Delivery</Text>
                <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
              </View>
              <Text style={styles.modeCardDescription}>
                For materials delivered by hand, walk-in, bicycle, auto-rickshaw, or any non-commercial vehicle mode.
              </Text>
              <View style={styles.tagContainer}>
                <View style={[styles.tag, styles.tagTeal]}>
                  <Text style={[styles.tagText, styles.tagTextTeal]}>Person Details</Text>
                </View>
                <View style={[styles.tag, styles.tagTeal]}>
                  <Text style={[styles.tagText, styles.tagTextTeal]}>ID Proof</Text>
                </View>
                <View style={[styles.tag, styles.tagTeal]}>
                  <Text style={[styles.tagText, styles.tagTextTeal]}>Photo Verification</Text>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Bike Pickup Card */}
        <TouchableOpacity
          onPress={onSelectBikePickup}
          style={[styles.modeCard, styles.modeCardOrange]}
          activeOpacity={0.7}
        >
          <View style={styles.modeCardContent}>
            <View style={[styles.iconContainer, styles.iconContainerOrange]}>
              <TruckIcon width={32} height={32} color="#F97316" />
            </View>
            <View style={styles.modeCardText}>
              <View style={styles.modeCardHeader}>
                <Text style={styles.modeCardTitle}>Bike / Two-Wheeler Pickup</Text>
                <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
              </View>
              <Text style={styles.modeCardDescription}>
                For consignments picked up by staff from courier offices or other locations using bike/scooter/two-wheeler.
              </Text>
              <View style={styles.tagContainer}>
                <View style={[styles.tag, styles.tagOrange]}>
                  <Text style={[styles.tagText, styles.tagTextOrange]}>Staff Details</Text>
                </View>
                <View style={[styles.tag, styles.tagOrange]}>
                  <Text style={[styles.tagText, styles.tagTextOrange]}>Bike Number</Text>
                </View>
                <View style={[styles.tag, styles.tagOrange]}>
                  <Text style={[styles.tagText, styles.tagTextOrange]}>Location Photo</Text>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {/* Help Section */}
        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>Need Help?</Text>
          <Text style={styles.helpItem}>• Use <Text style={styles.helpBold}>Courier Receipt</Text> for all courier service deliveries</Text>
          <Text style={styles.helpItem}>• Use <Text style={styles.helpBold}>Hand Delivery</Text> for walk-ins and person-to-person transfers</Text>
          <Text style={styles.helpItem}>• Use <Text style={styles.helpBold}>Bike Pickup</Text> when staff collects from courier office on bike</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#004080',
    padding: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  content: {
    flex: 1,
    padding: 8,
  },
  infoCard: {
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 14,
    color: '#1D4ED8',
  },
  modeCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  modeCardPurple: {
    borderColor: '#DDD6FE',
  },
  modeCardTeal: {
    borderColor: '#99F6E4',
  },
  modeCardOrange: {
    borderColor: '#FED7AA',
  },
  modeCardContent: {
    flexDirection: 'row',
    gap: 8,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainerPurple: {
    backgroundColor: '#F3E8FF',
  },
  iconContainerTeal: {
    backgroundColor: '#CCFBF1',
  },
  iconContainerOrange: {
    backgroundColor: '#FFEDD5',
  },
  modeCardText: {
    flex: 1,
  },
  modeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modeCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  modeCardDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  tagPurple: {
    backgroundColor: '#F3E8FF',
  },
  tagTeal: {
    backgroundColor: '#CCFBF1',
  },
  tagOrange: {
    backgroundColor: '#FFEDD5',
  },
  tagText: {
    fontSize: 12,
  },
  tagTextPurple: {
    color: '#6B21A8',
  },
  tagTextTeal: {
    color: '#0F766E',
  },
  tagTextOrange: {
    color: '#C2410C',
  },
  helpCard: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  helpTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  helpItem: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    lineHeight: 18,
  },
  helpBold: {
    fontWeight: '600',
  },
});
