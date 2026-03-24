import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, View } from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '@buildings-service/shared';

// Screens
import LoginScreen from '../screens/auth/LoginScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import ServiceRequestsScreen from '../screens/serviceRequests/ServiceRequestsScreen';
import ServiceRequestDetailScreen from '../screens/serviceRequests/ServiceRequestDetailScreen';
import CreateServiceRequestScreen from '../screens/serviceRequests/CreateServiceRequestScreen';
import PaymentsScreen from '../screens/payments/PaymentsScreen';
import QrScannerScreen from '../screens/qr/QrScannerScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import CommitteeScreen from '../screens/committee/CommitteeScreen';
import RoomBookingsScreen from '../screens/rooms/RoomBookingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const { user } = useAuth();
  const isWorker = user?.role === UserRole.MAINTENANCE_WORKER;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1976d2',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 4 },
        tabBarLabelStyle: { fontSize: 11 },
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'ראשי',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="dashboard" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ServiceRequestsTab"
        component={ServiceRequestsScreen}
        options={{
          tabBarLabel: 'קריאות',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="build" size={size} color={color} />,
        }}
      />
      {isWorker ? (
        <Tab.Screen
          name="QrScanTab"
          component={QrScannerScreen}
          options={{
            tabBarLabel: 'סריקה',
            tabBarIcon: ({ color, size }) => <MaterialIcons name="qr-code-scanner" size={size} color={color} />,
          }}
        />
      ) : (
        <Tab.Screen
          name="PaymentsTab"
          component={PaymentsScreen}
          options={{
            tabBarLabel: 'תשלומים',
            tabBarIcon: ({ color, size }) => <MaterialIcons name="payment" size={size} color={color} />,
          }}
        />
      )}
      <Tab.Screen
        name="NotificationsTab"
        component={NotificationsScreen}
        options={{
          tabBarLabel: 'התראות',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="notifications" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'פרופיל',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="person" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#1976d2" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="ServiceRequestDetail"
              component={ServiceRequestDetailScreen}
              options={{ headerShown: true, title: 'פרטי קריאה', headerBackTitle: 'חזרה' }}
            />
            <Stack.Screen
              name="CreateServiceRequest"
              component={CreateServiceRequestScreen}
              options={{ headerShown: true, title: 'קריאה חדשה', headerBackTitle: 'חזרה' }}
            />
            <Stack.Screen
              name="Committee"
              component={CommitteeScreen}
              options={{ headerShown: true, title: 'ועד בית', headerBackTitle: 'חזרה' }}
            />
            <Stack.Screen
              name="RoomBookings"
              component={RoomBookingsScreen}
              options={{ headerShown: true, title: 'הזמנת חדרים', headerBackTitle: 'חזרה' }}
            />
          </>
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
