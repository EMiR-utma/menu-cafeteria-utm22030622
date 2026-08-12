import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';

export default function MyOrdersScreen({ route, navigation }: { route: any, navigation: any }) {
  const { usuario } = route.params || {};
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await fetch(`http://192.168.1.70:8000/ordenes/usuario/${usuario?.id}`);
      const data = await response.json();
      if (response.ok) {
        setPedidos(data);
      } else {
        Alert.alert("Error", "No pudimos cargar tus pedidos.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const cancelarPedido = async (ordenId: number) => {
    try {
      const response = await fetch(`http://192.168.1.70:8000/ordenes/${ordenId}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado: 'cancelada' }),
      });

      if (response.ok) {
        Alert.alert("Éxito", `Tu pedido #${ordenId} ha sido cancelado.`);
        fetchOrders();
      } else {
        Alert.alert("Error", "No se pudo cancelar el pedido.");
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
        <Text className="text-amber-700 mt-2 font-medium">Cargando tus pedidos...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-orange-50/50 pt-12 px-4">
      <View className="flex-row justify-between items-center mb-6">
        <Text className="text-2xl font-extrabold text-amber-900">Mis Pedidos</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text className="text-amber-700 font-bold">Volver</Text>
        </TouchableOpacity>
      </View>

      {pedidos.length === 0 ? (
        <View className="flex-1 justify-center items-center">
          <Text className="text-amber-700/60 font-medium">Aún no has realizado pedidos.</Text>
        </View>
      ) : (
        <FlatList
          data={pedidos}
          keyExtractor={(item: any) => item.id.toString()}
          renderItem={({ item }: { item: any }) => (
            <TouchableOpacity 
              activeOpacity={0.8}
              onPress={() => navigation.navigate('OrderDetailScreen', { ordenId: item.id })}
              className="bg-white p-5 rounded-2xl mb-4 shadow-sm border border-amber-100"
            >
              <View className="flex-row justify-between mb-2">
                <Text className="font-bold text-amber-950">Orden #{item.id}</Text>
                <Text className={`font-bold uppercase ${
                  item.estado === 'pendiente' ? 'text-amber-600' : 
                  item.estado === 'cancelada' ? 'text-red-500' : 'text-orange-600'
                }`}>
                  {item.estado}
                </Text>
              </View>
              <Text className="text-amber-800/60 text-sm mb-2">Fecha: {item.fecha || 'Reciente'}</Text>
              <Text className="text-lg font-extrabold text-amber-600 mb-2">Total: ${item.total.toFixed(2)}</Text>
              
              <Text className="text-xs text-orange-600 font-bold mb-2">Toca para ver detalles →</Text>

              {item.estado !== 'completada' && item.estado !== 'completado' && item.estado !== 'cancelada' && (
                <TouchableOpacity 
                  className="bg-red-50 border border-red-200 py-2 px-3 rounded-xl mt-2 items-center"
                  onPress={(e) => {
                    e.stopPropagation();
                    cancelarPedido(item.id);
                  }}
                >
                  <Text className="text-red-600 font-bold text-xs">Cancelar mi pedido</Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}