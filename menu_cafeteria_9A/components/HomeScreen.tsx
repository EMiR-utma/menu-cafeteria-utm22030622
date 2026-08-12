import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

export default function HomeScreen({ navigation }: { navigation: any }) {
  return (
    <View className="flex-1 bg-orange-50/50 justify-center items-center px-6">
      
      {/* Encabezado / Branding */}
      <View className="items-center mb-12">
        <View className="w-24 h-24 bg-orange-100 border border-orange-200 rounded-full justify-center items-center mb-4 shadow-sm">
          <Text className="text-4xl">☕</Text>
        </View>
        <Text className="text-3xl font-extrabold text-amber-950 text-center">Cafetería 9A</Text>
        <Text className="text-amber-800/70 text-center mt-2 px-4">
          Autenticación rápida y segura mediante reconocimiento facial
        </Text>
      </View>

      {/* Botones de Navegación */}
      <View className="w-full">
        
        {/* Botón de Iniciar Sesión */}
        <TouchableOpacity 
          className="bg-amber-600 py-4 rounded-2xl shadow-md shadow-amber-900/10 w-full items-center mb-4"
          onPress={() => navigation.navigate('Login')}
        >
          <Text className="text-white text-lg font-bold">Iniciar Sesión con Rostro</Text>
        </TouchableOpacity>

        {/* Botón de Registro */}
        <TouchableOpacity 
          className="bg-white border border-amber-200 py-4 rounded-2xl w-full items-center shadow-sm"
          onPress={() => navigation.navigate('Register')}
        >
          <Text className="text-amber-900 text-lg font-bold">Registrar Nuevo Usuario</Text>
        </TouchableOpacity>

      </View>

    </View>
  );
}