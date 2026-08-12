import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';

export default function AdminDashboard({ route, navigation }: { route: any, navigation: any }) {
  const { usuario } = route.params || {};
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllOrders();
  }, []);

  const fetchAllOrders = async () => {
    try {
      const response = await fetch('http://192.168.1.70:8000/ordenes/');
      const data = await response.json();
      if (response.ok) {
        setOrdenes(data);
      } else {
        Alert.alert("Error", "No se pudieron cargar las órdenes.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const cambiarEstadoOrden = async (ordenId: number, nuevoEstado: string) => {
    try {
      const response = await fetch(`http://192.168.1.70:8000/ordenes/${ordenId}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: nuevoEstado }),
      });

      if (response.ok) {
        Alert.alert("Éxito", `Orden #${ordenId} actualizada a ${nuevoEstado}`);
        fetchAllOrders();
      } else {
        Alert.alert("Error", "No se pudo actualizar el estado de la orden.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
    }
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-orange-50">
        <ActivityIndicator size="large" color="#f97316" />
        <Text className="text-amber-700 mt-2 font-medium">Cargando panel de administración...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-orange-50/50 pt-12 px-4">
      {/* Cabecera */}
      <View className="flex-row justify-between items-center mb-6">
        <View>
          <Text className="text-2xl font-extrabold text-amber-900">Panel de Admin</Text>
          <Text className="text-amber-800/70 text-sm">Administrador: {usuario?.nombre}</Text>
        </View>
        <TouchableOpacity 
          className="bg-red-100 border border-red-200 px-3 py-2 rounded-xl"
          onPress={() => navigation.replace('Home')}
        >
          <Text className="text-red-700 font-bold text-xs">Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>

      {/* Botón para ir al CRUD de Productos */}
      <TouchableOpacity 
        className="bg-amber-600 py-3 rounded-2xl mb-4 items-center shadow-md shadow-amber-900/10"
        onPress={() => navigation.navigate('ProductManagement')}
      >
        <Text className="text-white font-bold text-base">📦 Administrar Productos y Catálogo</Text>
      </TouchableOpacity>

      <Text className="text-lg font-bold text-amber-900 mb-4">Órdenes de la Cafetería</Text>

      {ordenes.length === 0 ? (
        <View className="flex-1 justify-center items-center pb-20">
          <Text className="text-amber-700/60 font-medium">No hay órdenes registradas en el sistema.</Text>
        </View>
      ) : (
        <FlatList
          data={ordenes}
          keyExtractor={(item: any) => item.id.toString()}
          renderItem={({ item }: { item: any }) => {
            const esFinalizada = item.estado === 'completado' || item.estado === 'completada' || item.estado === 'cancelada';
            const nombreCliente = item.usuario_nombre || item.usuario?.nombre || `Usuario ID: ${item.usuario_id}`;

            return (
              <View className="bg-white p-4 rounded-2xl mb-4 shadow-sm border border-amber-100">
                <View className="flex-row justify-between mb-2">
                  <Text className="font-bold text-amber-950">Orden #{item.id} - {nombreCliente}</Text>
                  <Text className="font-bold text-amber-600">${item.total.toFixed(2)}</Text>
                </View>
                
                <Text className="text-amber-800/70 text-sm mb-3">
                  Estado actual: <Text className="font-bold uppercase text-amber-900">{item.estado}</Text>
                </Text>

                {!esFinalizada ? (
                  <View className="flex-row justify-end space-x-2">
                    {item.estado !== 'preparando' && (
                      <TouchableOpacity 
                        className="bg-amber-100 border border-amber-200 px-3 py-2 rounded-xl"
                        onPress={() => cambiarEstadoOrden(item.id, 'preparando')}
                      >
                        <Text className="text-amber-800 font-bold text-xs">Preparando</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity 
                      className="bg-orange-100 border border-orange-200 px-3 py-2 rounded-xl ml-2"
                      onPress={() => cambiarEstadoOrden(item.id, 'completado')}
                    >
                      <Text className="text-orange-800 font-bold text-xs">Completar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      className="bg-red-100 border border-red-200 px-3 py-2 rounded-xl ml-2"
                      onPress={() => cambiarEstadoOrden(item.id, 'cancelada')}
                    >
                      <Text className="text-red-700 font-bold text-xs">Cancelar</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View className="bg-amber-50/60 border border-amber-100 py-2 px-3 rounded-xl items-center mt-2">
                    <Text className="text-amber-800/80 font-bold text-xs">
                      {item.estado === 'cancelada' ? '🚫 Orden Cancelada (Sin cambios)' : '✅ Orden Completada (Finalizada)'}
                    </Text>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}
    </View>
  );
}