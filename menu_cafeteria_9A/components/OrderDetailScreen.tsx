import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';

export default function OrderDetailScreen({ route, navigation }: { route: any, navigation: any }) {
  const { ordenId } = route.params || {};
  const [detalleOrden, setDetalleOrden] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (ordenId) {
      fetchDetalleOrden();
    }
  }, [ordenId]);

  const fetchDetalleOrden = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://192.168.1.70:8000/ordenes/${ordenId}`);
      const data = await response.json();
      if (response.ok) {
        setDetalleOrden(data);
      } else {
        Alert.alert("Error", "No se pudieron cargar los detalles de la orden.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-orange-50">
        <ActivityIndicator size="large" color="#f97316" />
        <Text className="text-amber-700 mt-2 font-medium">Cargando detalles...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-orange-50/50 pt-12 px-4">
      {/* Cabecera */}
      <View className="flex-row justify-between items-center mb-4">
        <TouchableOpacity 
          className="bg-amber-100 border border-amber-200 px-3 py-2 rounded-xl"
          onPress={() => navigation.goBack()}
        >
          <Text className="text-amber-800 font-bold text-xs">← Volver</Text>
        </TouchableOpacity>
        <Text className="text-xl font-extrabold text-amber-900">Orden #{ordenId}</Text>
      </View>

      {/* Resumen de la Orden */}
      <View className="bg-white p-4 rounded-2xl shadow-sm border border-amber-100 mb-4">
        <View className="flex-row justify-between mb-2">
          <Text className="text-sm text-amber-800/70">Estado:</Text>
          <Text className="text-sm font-bold uppercase text-amber-600">{detalleOrden?.estado || 'Procesando'}</Text>
        </View>
        <View className="flex-row justify-between mb-2">
          <Text className="text-sm text-amber-800/70">Fecha:</Text>
          <Text className="text-sm text-amber-950">{detalleOrden?.fecha || 'N/A'}</Text>
        </View>
        <View className="flex-row justify-between border-t border-amber-100 pt-2 mt-1">
          <Text className="text-base font-bold text-amber-900">Total a pagar:</Text>
          <Text className="text-base font-extrabold text-amber-600">${detalleOrden?.total?.toFixed(2) || '0.00'}</Text>
        </View>
      </View>

      <Text className="text-base font-bold text-amber-900 mb-2">Productos en esta orden</Text>

      {/* Lista de productos que componen la orden */}
      <FlatList
        data={detalleOrden?.detalles || []}
        keyExtractor={(item: any, index: number) => index.toString()}
        renderItem={({ item }: { item: any }) => (
          <View className="bg-white p-4 rounded-xl mb-2 shadow-sm border border-amber-100 flex-row justify-between items-center">
            <View className="flex-1 pr-3">
              <Text className="text-sm font-bold text-amber-950">{item.nombre_producto}</Text>
              <Text className="text-amber-800/60 text-xs">Cantidad: {item.cantidad} x ${item.precio_unitario.toFixed(2)}</Text>
            </View>
            <Text className="text-amber-600 font-bold">${item.subtotal.toFixed(2)}</Text>
          </View>
        )}
      />
    </View>
  );
}