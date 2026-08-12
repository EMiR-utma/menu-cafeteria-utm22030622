import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

export default function CatalogScreen({ route, navigation }: { route: any, navigation: any }) {
  const { usuario } = route.params || {};
  const [productos, setProductos] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<number | null>(null);
  const [carrito, setCarrito] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Sincronizar el carrito cuando regreses de la pantalla de CartScreen
  useFocusEffect(
    useCallback(() => {
      if (route.params?.carritoActualizado) {
        setCarrito(route.params.carritoActualizado);
      }
    }, [route.params?.carritoActualizado])
  );

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        fetch('http://192.168.1.70:8000/productos/'),
        fetch('http://192.168.1.70:8000/categorias/')
      ]);
      
      const prodData = await prodRes.json();
      const catData = await catRes.json();

      if (prodRes.ok) setProductos(prodData || []);
      if (catRes.ok) setCategorias(catData || []);
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const agregarAlCarrito = (producto: any) => {
    setCarrito((prevCarrito) => {
      const existe = prevCarrito.find((item) => item.id === producto.id);
      if (existe) {
        return prevCarrito.map((item) =>
          item.id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      } else {
        return [...prevCarrito, { ...producto, cantidad: 1 }];
      }
    });
  };

  const totalItemsCarrito = carrito.reduce((sum, item) => sum + item.cantidad, 0);

  // Filtrado blindado contra nulos y errores de tipo
  const productosFiltrados = categoriaSeleccionada !== null
    ? productos.filter((p: any) => {
        if (!p || p.categoria_id === undefined || p.categoria_id === null) return false;
        return Number(p.categoria_id) === Number(categoriaSeleccionada);
      })
    : productos;

  const obtenerNombreCategoria = (catId: number) => {
    if (!catId || categorias.length === 0) return 'General';
    const cat = categorias.find((c: any) => Number(c?.id) === Number(catId));
    return cat ? cat.nombre : 'General';
  };

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-orange-50">
        <ActivityIndicator size="large" color="#f97316" />
        <Text className="text-amber-700 mt-2 font-medium">Preparando el menú...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-orange-50/50 pt-12 px-4">
      {/* Cabecera */}
      <View className="flex-row justify-between items-center mb-4">
        <View>
          <Text className="text-2xl font-extrabold text-amber-900">☕ Cafetería 9A</Text>
          <Text className="text-amber-700/80 text-sm">Bienvenido, {usuario?.nombre || 'Cliente'}</Text>
        </View>
        <View className="flex-row">
          <TouchableOpacity 
            className="bg-amber-100 px-3 py-2 rounded-xl mr-2 border border-amber-200"
            onPress={() => navigation.navigate('MyOrdersScreen', { usuario })}
          >
            <Text className="text-amber-800 font-bold text-xs">Mis Pedidos</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            className="bg-red-100 px-3 py-2 rounded-xl border border-red-200"
            onPress={() => navigation.replace('Home')}
          >
            <Text className="text-red-700 font-bold text-xs">Salir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Botón Carrito limpio sin funciones en los parámetros */}
      <TouchableOpacity 
        className="bg-amber-600 p-4 rounded-2xl mb-4 flex-row justify-between items-center shadow-md shadow-amber-900/10"
        onPress={() => navigation.navigate('CartScreen', { 
          carrito: carrito, 
          usuarioId: usuario?.id 
        })}
      >
        <Text className="text-white font-bold text-base">🛒 Ver Carrito</Text>
        <View className="bg-white px-3 py-1 rounded-full">
          <Text className="text-amber-700 font-extrabold">{totalItemsCarrito} ítems</Text>
        </View>
      </TouchableOpacity>

      {/* Filtros de Categorías */}
      <Text className="text-sm font-bold text-amber-900/80 mb-2">Filtrar por Categoría:</Text>
      
      <View className="flex-row flex-wrap gap-2 mb-3">
        <TouchableOpacity
          onPress={() => setCategoriaSeleccionada(null)}
          className={`px-3.5 py-2 rounded-xl border justify-center ${
            categoriaSeleccionada === null 
              ? 'bg-amber-600 border-amber-600 shadow-sm' 
              : 'bg-white border-amber-200'
          }`}
        >
          <Text className={`font-bold text-xs ${categoriaSeleccionada === null ? 'text-white' : 'text-amber-900'}`}>
            🍽️ Todos
          </Text>
        </TouchableOpacity>

        {categorias.map((cat: any, index: number) => (
          <TouchableOpacity
            key={`cat-${cat.id || index}`}
            onPress={() => setCategoriaSeleccionada(cat.id)}
            className={`px-3.5 py-2 rounded-xl border justify-center ${
              Number(categoriaSeleccionada) === Number(cat.id) 
                ? 'bg-amber-600 border-amber-600 shadow-sm' 
                : 'bg-white border-amber-200'
            }`}
          >
            <Text className={`font-bold text-xs ${Number(categoriaSeleccionada) === Number(cat.id) ? 'text-white' : 'text-amber-900'}`}>
              {cat.nombre}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-lg font-bold text-amber-900 mb-3">Menú Disponible</Text>

      {/* Lista de Productos */}
      {productosFiltrados.length === 0 ? (
        <View className="flex-1 justify-center items-center pb-20">
          <Text className="text-amber-700/60 font-medium">No hay productos disponibles en esta categoría.</Text>
        </View>
      ) : (
        <FlatList
          data={productosFiltrados}
          keyExtractor={(item: any, index: number) => `prod-${item.id || 'item'}-${index}`}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }: { item: any }) => (
            <View className="bg-white p-4 rounded-2xl mb-3 shadow-sm border border-amber-100 flex-row justify-between items-center">
              <View className="flex-1 pr-2">
                <View className="flex-row items-center mb-1">
                  <Text className="text-base font-bold text-amber-950 mr-2">{item.nombre}</Text>
                  <View className="bg-orange-100 px-2 py-0.5 rounded-md border border-orange-200">
                    <Text className="text-orange-900 text-[10px] font-bold">
                      {obtenerNombreCategoria(item.categoria_id)}
                    </Text>
                  </View>
                </View>
                <Text className="text-amber-800/70 text-xs mt-1">{item.descripcion || 'Sin descripción'}</Text>
                <Text className="text-amber-600 font-extrabold text-base mt-1">${Number(item.precio || 0).toFixed(2)}</Text>
              </View>

              <TouchableOpacity 
                className="bg-orange-50 border border-orange-200 px-4 py-2.5 rounded-xl shadow-sm"
                onPress={() => agregarAlCarrito(item)}
              >
                <Text className="text-orange-700 font-bold text-xs">+ Agregar</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}