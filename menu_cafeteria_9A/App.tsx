import "./global.css";
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Importar pantallas de Autenticación
import HomeScreen from './components/HomeScreen'; 
import LoginScreen from './components/LoginScreen'; 
import RegisterScreen from './components/RegisterScreen'; 

// Importar pantallas del Cliente (Fase 3 / Lógica 9A)
import CatalogScreen from './components/CatalogScreen';
import CartScreen from './components/CartScreen';
import MyOrdersScreen from './components/MyOrdersScreen';
import OrderDetailScreen from './components/OrderDetailScreen';

// Importar pantallas del Admin (Fase 3 / Lógica 9A)
import AdminDashboard from './components/AdminDashboard';
import ProductManagementScreen from './components/ProductManagementScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName="Home" 
        screenOptions={{ headerShown: false }}
      >
        {/* Rutas de Autenticación */}
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />

        {/* Rutas del Flujo de Cliente (Corregidas para coincidir con las navegaciones) */}
        <Stack.Screen name="CatalogScreen" component={CatalogScreen} />
        <Stack.Screen name="CartScreen" component={CartScreen} />
        <Stack.Screen name="MyOrdersScreen" component={MyOrdersScreen} />
        <Stack.Screen name="OrderDetailScreen" component={OrderDetailScreen} />

        {/* Rutas del Flujo de Admin */}
        <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
        <Stack.Screen name="ProductManagement" component={ProductManagementScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}