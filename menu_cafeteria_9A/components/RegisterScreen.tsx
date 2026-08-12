import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function RegisterScreen({ navigation }: { navigation: any }) {
  const [nombre, setNombre] = useState('');
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [permission, requestPermission] = useCameraPermissions();
  const [loading, setLoading] = useState(false);
  const cameraRef = useRef<any>(null);

  if (!permission || !permission.granted) {
    return (
      <View className="flex-1 justify-center items-center p-6 bg-orange-50">
        <Text className="text-lg text-center mb-4 text-amber-900 font-medium">Necesitamos acceso a la cámara para el registro facial.</Text>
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

  const handleRegister = async () => {
    if (!nombre.trim()) {
      Alert.alert("Campo requerido", "Por favor ingresa tu nombre.");
      return;
    }

    if (!cameraRef.current) return;
    try {
      setLoading(true);
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7, skipProcessing: true });
      
      const formData = new FormData();
      formData.append('nombre', nombre);
      formData.append('file', {
        uri: photo.uri,
        type: 'image/jpeg',
        name: 'register_face.jpg',
      } as any);

      const response = await fetch('http://192.168.1.70:8000/usuarios/', {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert("¡Registro Exitoso!", "Tu cuenta y rostro han sido registrados.", [
          { text: "Iniciar Sesión", onPress: () => navigation.replace('Login') }
        ]);
      } else {
        Alert.alert("Error", data.detail || "No se pudo completar el registro.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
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

          <View className="mb-6 bg-white/95 p-5 rounded-3xl shadow-xl border border-amber-100">
            <Text className="text-amber-950 text-2xl font-bold text-center mb-1">Registro de Usuario</Text>
            <Text className="text-amber-800/70 text-center mb-4 text-sm">Ingresa tu nombre y captura tu rostro</Text>

            <TextInput
              className="bg-orange-50/50 p-4 rounded-xl mb-4 border border-orange-200 text-amber-950"
              placeholder="Nombre completo"
              placeholderTextColor="#9ca3af"
              value={nombre}
              onChangeText={setNombre}
            />
            
            {loading ? (
              <ActivityIndicator size="large" color="#f97316" className="py-4" />
            ) : (
              <TouchableOpacity 
                className="bg-amber-600 w-full py-4 rounded-2xl shadow-md mb-2 items-center"
                onPress={handleRegister}
              >
                <Text className="text-white text-lg font-bold">Registrar con Rostro</Text>
              </TouchableOpacity>
            )}
          </View>

        </View>
      </CameraView>
    </View>
  );
}