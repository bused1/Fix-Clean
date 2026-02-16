import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider } from './AuthContext';

import Ara from './app/(tabs)/Ara';
import Giris from './app/(tabs)/Giris';
import Kayit from './app/(tabs)/Kayıt';
import Profil from './app/(tabs)/Profil';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              let iconName;

              switch (route.name) {
                case 'Ara':
                  iconName = focused ? 'search' : 'search-outline';
                  break;
                case 'Giriş':
                  iconName = focused ? 'log-in' : 'log-in-outline';
                  break;
                case 'Kayıt':
                  iconName = focused ? 'person-add' : 'person-add-outline';
                  break;
                case 'Profil':
                  iconName = focused ? 'person-circle' : 'person-circle-outline';
                  break;
              }

              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: '#007bff',
            tabBarInactiveTintColor: 'gray',
            headerShown: false, // İsteğe bağlı
          })}
        >
          <Tab.Screen name="AnaSayfa" component={AnaSayfa} />
          <Tab.Screen name="Ara" component={Ara} />
          <Tab.Screen name="Giriş" component={Giris} />
          <Tab.Screen name="Kayıt" component={Kayit} />
          <Tab.Screen name="Profil" component={Profil} />
        </Tab.Navigator>
      </NavigationContainer>
    </AuthProvider>
  );
}
