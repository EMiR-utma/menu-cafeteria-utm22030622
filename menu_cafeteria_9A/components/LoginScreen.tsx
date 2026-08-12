import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function LoginScreen({ navigation }: { navigation: any }) {
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef<any>(null);

  if (!permission || !permission.granted) {
    return (
      <View className="flex-1 justify-center items-center p-6 bg-orange-50">
        <Text className="text-lg text-center mb-4 text-amber-900 font-medium">Necesitamos acceso a la cámara para el reconocimiento facial.</Text>
        <TouchableOpacity className="bg-amber-600 p-4 rounded-xl mb-3 w-full items-center shadow-sm" onPress={requestPermission}>
          <Text className="text-white font-bold">Conceder Permiso</Text>
        </TouchableOpacity>
        <TouchableOpacity className="p-2 w-full items-center" onPress={() => navigation.goBack()}>
          <Text className="text-amber-700 font-bold">Volver al Inicio</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const handleBiometricLogin = async () => {
    if (!cameraRef.current) return;
    try {
      setLoading(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, skipProcessing: true });
      
      const formData = new FormData();
      formData.append('file', {
        uri: photo.uri,
        type: 'image/jpeg',
        name: 'login_face.jpg',
      } as any);

      const response = await fetch('http://192.168.1.70:8000/login_biometrico/', {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert("¡Bienvenido!", data.mensaje);
        if (data.usuario.rol === 'admin') {
          navigation.replace('AdminDashboard', { usuario: data.usuario });
        } else {
          navigation.replace('CatalogScreen', { usuario: data.usuario });
        }
      } else {
        Alert.alert("Acceso Denegado", data.detail || "Rostro no reconocido.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-black">
      <CameraView style={{ flex: 1 }} facing={facing} ref={cameraRef}>
        <View className="flex-1 justify-between p-6 bg-black/40">
          
          <View className="mt-12 flex-row justify-between items-center">
            <TouchableOpacity 
              className="bg-black/50 px-4 py-2 rounded-full border border-white/20"
              onPress={() => navigation.goBack()}
            >
              <Text className="text-white font-bold">← Volver</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              className="bg-black/50 px-4 py-2 rounded-full border border-white/20"
              onPress={toggleCameraFacing}
            >
              <Text className="text-white font-bold">🔄 Voltear Cámara</Text>
            </TouchableOpacity>
          </View>

          <View className="mb-6 items-center">
            <Text className="text-white text-3xl font-bold text-center mb-2">Iniciar Sesión</Text>
            <Text className="text-orange-100/90 text-center mb-6 text-sm">Coloca tu rostro frente a la cámara</Text>
            
            {loading ? (
              <ActivityIndicator size="large" color="#f97316" className="mb-6" />
            ) : (
              <TouchableOpacity 
                className="bg-amber-600 w-full py-4 rounded-2xl shadow-lg mb-4 items-center"
                onPress={handleBiometricLogin}
              >
                <Text className="text-white text-lg font-bold">Escanear Rostro</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              className="py-2"
              onPress={() => navigation.navigate('Register')}
            >
              <Text className="text-gray-200 text-center text-base">¿No tienes cuenta? <Text className="text-orange-400 font-bold">Regístrate</Text></Text>
            </TouchableOpacity>
          </View>

        </View>
      </CameraView>
    </View>
  );
}