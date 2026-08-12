import React, { useState, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Alert, TextInput } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function OpenCamera() {
  // CAMBIO AQUÍ: Iniciamos con 'back' en lugar de 'front'
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [nombre, setNombre] = useState('');
  const cameraRef = useRef<any>(null);

  // Función para alternar entre cámaras
  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Necesitamos permisos para usar la cámara</Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.text}>Conceder Permiso</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const tomarFotoYRegistrar = async () => {
    if (!nombre.trim()) {
      Alert.alert("Error", "Por favor ingresa el nombre del usuario.");
      return;
    }

    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.5, base64: false });
        
        const formData = new FormData();
        formData.append('nombre_completo', nombre);
        formData.append('rol', 'cliente');
        
        const filename = photo.uri.split('/').pop() || 'foto.jpg';
        formData.append('file', {
          uri: photo.uri,
          name: filename,
          type: 'image/jpeg',
        } as any);

        const response = await fetch('http://192.168.1.70:8000/registro_usuario/', {
          method: 'POST',
          body: formData,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        const data = await response.json();

        if (response.ok) {
          Alert.alert("Éxito", `Usuario registrado correctamente (ID: ${data.id})`);
          setNombre('');
        } else {
          Alert.alert("Error del Servidor", data.detail || "No se pudo registrar");
        }

      } catch (error) {
        console.error(error);
        Alert.alert("Error", "Fallo al conectar con el servidor.");
      }
    }
  };

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
        <View style={styles.overlay}>
          {/* Botón para cambiar de cámara */}
          <TouchableOpacity style={styles.flipButton} onPress={toggleCameraFacing}>
            <Text style={styles.text}>Voltear Cámara</Text>
          </TouchableOpacity>

          <View style={styles.formContainer}>
            <Text style={styles.label}>Nombre del Usuario:</Text>
            <TextInput
              style={styles.input}
              placeholder="ej. Juan Pérez"
              placeholderTextColor="#888"
              value={nombre}
              onChangeText={setNombre}
            />
            <TouchableOpacity style={styles.captureButton} onPress={tomarFotoYRegistrar}>
              <Text style={styles.captureText}>Tomar Foto y Registrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
  message: { textAlign: 'center', paddingBottom: 10, fontSize: 16 },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'space-between', padding: 20 },
  flipButton: {
    marginTop: 40,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  formContainer: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  label: { fontSize: 16, fontWeight: 'bold', marginBottom: 5, color: '#333' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    backgroundColor: '#f9f9f9',
    color: '#000',
  },
  captureButton: { backgroundColor: '#007AFF', padding: 15, borderRadius: 8, alignItems: 'center' },
  captureText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  button: { backgroundColor: '#007AFF', padding: 10, borderRadius: 5, alignSelf: 'center' },
  text: { fontSize: 16, color: 'white', fontWeight: 'bold' },
});