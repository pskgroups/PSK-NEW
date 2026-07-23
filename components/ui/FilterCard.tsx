import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import React, { useEffect, useMemo, useState } from 'react';
import { siteList, vendorList } from '../../types';
import ChevronDownIcon from '../svg/ChevronDownIcon';
import { DatePickerModal } from './date-picker-modal';
import { DropdownModal } from './dropdown-modal';

import {
    DimensionValue,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import FilterIcon from '../svg/FilterIcon';
import XIcon from '../svg/XIcon';

type Props = {
    visible: boolean;
    onClose: () => void;
    maxHeight?: DimensionValue;
    width?: DimensionValue;
    onApply?: (filters: {
        site: string;
        vendor: string;
        fromDate?: string;
        toDate?: string;
    }) => void;
};

const FilterCard: React.FC<Props> = ({ visible, onClose, onApply, maxHeight = '80%',
    width = '90%', }) => {
    // const [site, setSite] = useState<string>('ALL PROJECTS');
    // const [vendor, setVendor] = useState<string>('ALL SUPPLIER');

    const { user } = useUserContext();
    const [site, setSelectedSiteName] = useState("");
    const [vendor, setSelectedVendorName] = useState("");

    const [showSiteDropdown, setShowSiteDropdown] = useState(false);
    const [showVendorDropdown, setShowVendorDropdown] = useState(false);


    const [showFromPicker, setShowFromPicker] = useState(false);
    const [showToPicker, setShowToPicker] = useState(false);



    const getCurrentDate = () => {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, "0");
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const year = today.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const [fromDate, setFromDatePick] = useState(getCurrentDate());
    const [toDate, setToDatePick] = useState(getCurrentDate());


    const handleApply = () => {

        console.log('handleApply', fromDate);

        onApply?.({ site, vendor, fromDate, toDate });
    };

    const vendorList: vendorList[] = selectByKey('select_inventory_vendorlist', []) as vendorList[];
    const siteList: siteList[] = selectByKey('select_inventory_sitelist', [user?.mailid]) as siteList[];


    const siteNames = Array.from(
        new Set(siteList.map((project) => project.PROJID).filter(Boolean)),
    ).sort();

    const vendorNames = Array.from(
        new Set(vendorList.map((project) => project.PARTYNAME).filter(Boolean)),
    ).sort();



    // Format site names for DropdownModal
    const siteItems = useMemo(() => {
        return siteNames.map((projectName) => ({
            id: projectName,
            label: projectName,
            value: projectName,
        }));
    }, [siteNames]);


    // Format vendor names for DropdownModal
    const vendorItems = useMemo(() => {
        return vendorNames.map((projectName) => ({
            id: projectName,
            label: projectName,
            value: projectName,
        }));
    }, [vendorNames]);


    const parseDDMMYYYYToDate = (value?: string) => {
        if (!value) return undefined;

        const [day, month, year] = value.split('/');
        if (!day || !month || !year) return undefined;

        const d = new Date(
            Number(year),
            Number(month) - 1,
            Number(day)
        );
        d.setHours(0, 0, 0, 0);
        return d;
    };

    const hideDropdowns = () => {
        setShowSiteDropdown(false);
        setShowVendorDropdown(false);

    };

    useEffect(() => {

        if (visible) {
            setFromDatePick(getCurrentDate);
            setToDatePick(getCurrentDate);
            setSelectedSiteName("");
            setSelectedVendorName("");
        }
    }, [visible]);



    const handleSiteSelect = (siteName: string) => {
        setSelectedSiteName(siteName);

    };


    const handleVendorSelect = (vendorName: string) => {
        setSelectedVendorName(vendorName);
    };



    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}

            >
                <View style={[styles.content, { maxHeight, width }]}>

                    <View style={styles.header}>
                        <FilterIcon color="#6B7280" width={23} height={23} />
                        <Text style={styles.title}> Filters</Text>

                        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                            <XIcon width={24} height={24} color="#6B7280" />
                        </TouchableOpacity>
                    </View>

                    {/* 
                    <View style={styles.row}>
                        <View style={styles.dropdown}>
                            <Picker selectedValue={site}
                                style={styles.dropdown}
                                onValueChange={setSite}>
                                <Picker.Item label="All Sites" value="ALL" />
                                {siteList.map((item) => (
                                    <Picker.Item
                                        key={item.PROJECTMASTID}
                                        label={item.PROJID}
                                        value={item.PROJID}
                                    />
                                ))}
                            </Picker>
                        </View> */}




                    <View style={styles.row}>
                        <View style={styles.dropdown}>
                            <TouchableOpacity
                                onPress={() => setShowSiteDropdown(true)}
                                style={styles.dropdownTrigger}
                            >
                                <Text
                                    style={[
                                        styles.dropdownText,
                                        !site && styles.dropdownPlaceholder,
                                    ]}
                                >
                                    {site || "ALL SITES"}
                                </Text>
                                <ChevronDownIcon width={16} height={16} color="#6B7280" />
                            </TouchableOpacity>
                        </View>



                        <View style={styles.dropdown}>
                            <TouchableOpacity
                                onPress={() => setShowVendorDropdown(true)}
                                style={styles.dropdownTrigger}
                            >
                                <Text
                                    style={[
                                        styles.dropdownText,
                                        !vendor && styles.dropdownPlaceholder,
                                    ]}
                                >
                                    {vendor || "ALL VENDORS"}
                                </Text>
                                <ChevronDownIcon width={16} height={16} color="#6B7280" />
                            </TouchableOpacity>
                        </View>




                        {/* <View style={styles.dropdown}>
                            <Picker
                                selectedValue={vendor}
                                onValueChange={(value) => setVendor(value)}
                            >
                                <Picker.Item label="All Vendors" value="ALL" />

                                {vendorList.map((item) => (
                                    <Picker.Item
                                        key={item.PARTYMASTID}
                                        label={item.PARTYNAME}
                                        value={item.PARTYNAME}
                                    />
                                ))}
                            </Picker>
                        </View> */}




                    </View>

                    {/* Date Pickers */}
                    <View style={styles.row}>
                        <TouchableOpacity
                            style={styles.dateBox}
                            onPress={() => setShowFromPicker(true)}
                        >
                            <Text style={styles.dateText}>{fromDate}</Text>
                        </TouchableOpacity>






                        <TouchableOpacity
                            style={styles.dateBox}
                            onPress={() => setShowToPicker(true)}
                        >
                            <Text style={styles.dateText}>{toDate}</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Apply Button */}
                    <TouchableOpacity style={styles.button} onPress={handleApply}>
                        <Text style={styles.buttonText}>Apply Filters</Text>
                    </TouchableOpacity>

                    {/* Date Pickers */}
                    {showFromPicker && (
                        <DatePickerModal
                            visible={showFromPicker}
                            onClose={() => setShowFromPicker(false)}
                            onSelect={(date) => {
                                const [year, month, day] = date.split("-");
                                setFromDatePick(`${day}/${month}/${year}`);
                                //  if (date) setFromDate(date);

                                setShowFromPicker(false);
                            }}
                            selectedDate={
                                fromDate
                                    ? (() => {
                                        try {
                                            const [day, month, year] = fromDate.split("/");
                                            if (day && month && year) {
                                                return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
                                            }
                                        } catch (e) {
                                        }
                                        return undefined;
                                    })()
                                    : undefined
                            }
                            // minimumDate={new Date()}
                            maximumDate={new Date()}
                        />

                    )}

                    {showToPicker && (
                        <DatePickerModal
                            visible={showToPicker}
                            onClose={() => setShowToPicker(false)}
                            onSelect={(date) => {
                                const [year, month, day] = date.split("-");
                                setToDatePick(`${day}/${month}/${year}`);
                                setShowToPicker(false);
                            }}
                            selectedDate={
                                toDate
                                    ? (() => {
                                        try {
                                            const [day, month, year] = toDate.split("/");
                                            if (day && month && year) {
                                                return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
                                            }
                                        } catch (e) {
                                        }
                                        return undefined;
                                    })()
                                    : undefined
                            }
                            minimumDate={parseDDMMYYYYToDate(fromDate)}
                            maximumDate={new Date()}
                        />


                    )}

                </View>
            </TouchableOpacity>


            <DropdownModal
                visible={showSiteDropdown}
                onClose={() => setShowSiteDropdown(false)}
                items={siteItems}
                selectedValue={site}
                onSelect={(item) => {
                    if (item && typeof item !== "string") {
                        handleSiteSelect(item.value || item.id);
                    } else if (typeof item === "string") {
                        handleSiteSelect(item);
                    } else if (item === null) {
                        handleSiteSelect("");
                    }
                    setShowSiteDropdown(false);
                }}
                title="Select Site"
            />


            <DropdownModal
                visible={showVendorDropdown}
                onClose={() => setShowVendorDropdown(false)}
                items={vendorItems}
                selectedValue={vendor}
                onSelect={(item) => {
                    if (item && typeof item !== "string") {
                        handleVendorSelect(item.value || item.id);
                    } else if (typeof item === "string") {
                        handleVendorSelect(item);
                    } else if (item === null) {
                        handleVendorSelect("");
                    }
                    setShowVendorDropdown(false);
                }}
                title="Select Vendor"
            />
        </Modal>



    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff',

        padding: 16,
        margin: 16,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 6,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
        marginBottom: 8,
    },
    content: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        width: '80%',
        elevation: 4,
        padding: 10,
    },
    row: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 12,
    },
    dropdown: {
        flex: 1,

        overflow: 'hidden',
    },
    dateBox: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#D1D5DB',
        borderRadius: 8,
        paddingVertical: 14,
        paddingHorizontal: 12,
        justifyContent: 'center',
    },
    dateText: {
        color: '#6B7280',
    },
    button: {
        marginTop: 8,
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        paddingVertical: 14,
        alignItems: 'center',
    },
    buttonText: {
        fontWeight: '600',
        color: '#111827',
    },
    closeButton: {
        padding: 4,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: '#374151',
        flex: 1,
    },
    dropdownTrigger: {
        height: 48,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        paddingHorizontal: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
    },
    dropdownText: {
        fontSize: 14,
        color: "#1F2937",
        flex: 1,
    },
    dropdownPlaceholder: {
        color: "#9CA3AF",
    },
});


export default FilterCard;
