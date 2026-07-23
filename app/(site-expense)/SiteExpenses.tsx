import { useRouter } from 'expo-router';
import { useUserContext } from '@/context/UserContext';
import ExecutiveDashboard from './(dashboard)/ExecutiveDashboard';
import ProjectManagerDashboard from './(dashboard)/ProjectManagerDashboard';
import AGMDashboard from './(dashboard)/AGMDashboard';
import TechnicalGMDashboard from './(dashboard)/TechnicalGMDashboard';
import ProjectGMDashboard from './(dashboard)/ProjectGMDashboard';
import ERPAuditorDashboard from './(dashboard)/ERPAuditorDashboard';
import HOAccountantDashboard from './(dashboard)/HOAccountantDashboard';
import HOAdminDashboard from './(dashboard)/HOAdminDashboard';
import { View, Text, BackHandler, TouchableOpacity } from 'react-native';
import { useEffect } from 'react';
import MDDashboard from './(dashboard)/MDDashboard';

export default function TabsLayout() {
    const router = useRouter();
    const { user } = useUserContext();
    if (!user) {
        router.replace('/');
        return null;
    }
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

    return (
        <>
             {user?.rolename === 'SITE ACCOUNTANT ROLE' ? (
                    <ExecutiveDashboard/>
                ) : user?.rolename === 'PM ROLE' ? (
                        <ProjectManagerDashboard />
                        ) : user?.rolename === 'AGM ROLE' ? (
                            <AGMDashboard />
                        ) : (user?.rolename === 'GMT ROLE' || user?.rolename === 'TECHNICAL ROLE') ? (
                            <TechnicalGMDashboard />
                        ) : user?.rolename === 'P & M ROLE' ? (
                            <ProjectGMDashboard />
                        ) : user?.rolename === 'ERP AUDIT ROLE' ? (
                            <ERPAuditorDashboard />
                        ) : user?.rolename === 'ADMINSTRATIVE ROLE' ? (
                            <HOAdminDashboard />
                        ) : user?.rolename === 'ACCOUNTS ROLE' ? (
                            <HOAccountantDashboard/>
                        ) : user?.rolename === 'MD ROLE' ? (
                            <MDDashboard />
                        ) : <>
                        <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10}}>
                            <Text style={{fontSize: 16, fontWeight: 'bold'}}>You are not authorized to access this page</Text>
                            <TouchableOpacity style={{padding: 10, backgroundColor: '#007bff', borderRadius: 5}} onPress={() => router.back()}>
                                <Text style={{color: '#fff', fontSize: 16, fontWeight: 'bold'}}>Go Back</Text>
                            </TouchableOpacity>
                        </View>
                        </>}
        </>

    );

    

}