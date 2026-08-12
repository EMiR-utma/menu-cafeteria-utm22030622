import React, { useState } from 'react';
import { View, Text, TouchableOpacity, FlatList, Alert } from 'react-native';

export default function CartScreen({ navigation, route }: { navigation: any, route: any }) {
  const [carrito, setCarrito] = useState(route.params?.carrito || []);
  const usuarioId = route.params?.usuarioId || 1;

  // Actualizar parámetros en la pantalla anterior de forma serializable y segura
  const actualizarYNotificar = (nuevoCarrito: any[]) => {
    setCarrito(nuevoCarrito);
    navigation.setParams({ carritoActualizado: nuevoCarrito });
  };

  const incrementar = (id: number) => {
    const nuevoCarrito = carrito.map((item: any) => 
      item.id === id ? { ...item, cantidad: item.cantidad + 1 } : item
    );
    actualizarYNotificar(nuevoCarrito);
  };

  const decrementar = (id: number) => {
    const nuevoCarrito = carrito.map((item: any) => {
      if (item.id === id) {
        return { ...item, cantidad: item.cantidad - 1 };
      }
      return item;
    }).filter((item: any) => item.cantidad > 0);
    
    actualizarYNotificar(nuevoCarrito);
  };

  const calcularTotal = () => {
    return carrito.reduce((sum: number, item: any) => sum + (item.precio * item.cantidad), 0).toFixed(2);
  };

  const confirmarOrden = async () => {
    if (carrito.length === 0) {
      Alert.alert("Carrito vacío", "Agrega productos antes de confirmar.");
      return;
    }

    const detalles = carrito.map((item: any) => ({
      producto_id: item.id,
      cantidad: item.cantidad
    }));

    try {
      const response = await fetch('http://192.168.1.70:8000/ordenes/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario_id: usuarioId, detalles })
      });

      if (response.ok) {
        Alert.alert("¡Orden Creada!", "Tu pedido ha sido registrado con éxito en la cafetería.");
        actualizarYNotificar([]);
        navigation.goBack();
      } else {
        Alert.alert("Error", "No se pudo procesar la orden.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
    }
  };

  return (
    <View className="flex-1 bg-orange-50/50 pt-12 px-4">
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-xl font-extrabold text-amber-900">🛒 Carrito de Compras</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text className="text-amber-700 font-bold">Volver</Text>
        </TouchableOpacity>
      </View>

      {carrito.length === 0 ? (
        <View className="flex-1 justify-center items-center pb-20">
          <Text className="text-amber-700/60 font-medium">Tu carrito está vacío.</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={carrito}
            keyExtractor={(item: any) => item.id.toString()}
            renderItem={({ item }: { item: any }) => (
              <View className="bg-white p-4 rounded-2xl mb-3 shadow-sm border border-amber-100 flex-row justify-between items-center">
                <View className="flex-1 pr-2">
                  <Text className="text-base font-bold text-amber-950">{item.nombre}</Text>
                  <Text className="text-amber-600 font-bold">${item.precio.toFixed(2)} c/u</Text>
                  <Text className="text-amber-800/60 text-xs mt-1">Subtotal: ${(item.precio * item.cantidad).toFixed(2)}</Text>
                </View>

                {/* Controles de Incremento y Decremento */}
                <View className="flex-row items-center space-x-3 bg-orange-50/80 border border-orange-100 px-3 py-1.5 rounded-xl">
                  <TouchableOpacity onPress={() => decrementar(item.id)} className="px-2">
                    <Text className="text-lg font-bold text-red-500">-</Text>
                  </TouchableOpacity>

                  <Text className="font-bold text-amber-950 text-base">{item.cantidad}</Text>

                  <TouchableOpacity onPress={() => incrementar(item.id)} className="px-2">
                    <Text className="text-lg font-bold text-amber-600">+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />

          {/* Total y Botón de Confirmación */}
          <View className="bg-white p-4 rounded-2xl shadow-sm border border-amber-100 mb-6 mt-2">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-base font-bold text-amber-900/70">Total a Pagar:</Text>
              <Text className="text-2xl font-extrabold text-amber-600">${calcularTotal()}</Text>
            </View>

            <TouchableOpacity 
              className="bg-amber-600 p-4 rounded-2xl items-center shadow-md shadow-amber-900/10"
              onPress={confirmarOrden}
            >
              <Text className="text-white font-bold text-base">Confirmar Orden de Compra</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}