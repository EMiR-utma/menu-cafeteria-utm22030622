import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';

export default function ProductManagementScreen({ navigation }: { navigation: any }) {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoriaNombreInput, setCategoriaNombreInput] = useState('');
  const [editandoId, setEditandoId] = useState<number | null>(null);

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

      if (prodRes.ok) setProductos(prodData);
      if (catRes.ok) setCategorias(catData);
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "No se pudo conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  const guardarProducto = async () => {
    if (!nombre || !precio || !categoriaNombreInput.trim()) {
      Alert.alert("Campos requeridos", "El nombre, el precio y la categoría son obligatorios.");
      return;
    }

    try {
      let categoriaIdFinal = null;
      const nombreCatLimpio = categoriaNombreInput.trim().toLowerCase();

      const categoriaExistente = categorias.find(
        (c: any) => c.nombre.trim().toLowerCase() === nombreCatLimpio
      );

      if (categoriaExistente) {
        categoriaIdFinal = categoriaExistente.id;
      } else {
        const catRes = await fetch('http://192.168.1.70:8000/categorias/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nombre: categoriaNombreInput.trim() })
        });

        if (catRes.ok) {
          const nuevaCategoria = await catRes.json();
          categoriaIdFinal = nuevaCategoria.id;
        } else {
          Alert.alert("Error", "No se pudo registrar la nueva categoría.");
          return;
        }
      }

      const url = editandoId 
        ? `http://192.168.1.70:8000/productos/${editandoId}`
        : 'http://192.168.1.70:8000/productos/';
      
      const method = editandoId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoria_id: categoriaIdFinal,
          nombre,
          precio: parseFloat(precio),
          descripcion: descripcion || null
        })
      });

      if (response.ok) {
        Alert.alert("Éxito", editandoId ? "Producto actualizado correctamente" : "Producto creado correctamente");
        limpiarFormulario();
        fetchData();
      } else {
        const errData = await response.json();
        Alert.alert("Error", errData.detail || "No se pudo guardar el producto.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error de red", "Ocurrió un error al intentar guardar.");
    }
  };

  const prepararEdicion = (item: any) => {
    setEditandoId(item.id);
    setNombre(item.nombre);
    setPrecio(item.precio.toString());
    setDescripcion(item.descripcion || '');
    
    const cat = categorias.find((c: any) => c.id === item.categoria_id);
    setCategoriaNombreInput(cat ? cat.nombre : '');
  };

  const limpiarFormulario = () => {
    setEditandoId(null);
    setNombre('');
    setPrecio('');
    setDescripcion('');
    setCategoriaNombreInput('');
  };

  const eliminarProducto = (id: number) => {
    Alert.alert(
      "Confirmar eliminación",
      "¿Estás seguro de que deseas eliminar este producto?",
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Eliminar", 
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(`http://192.168.1.70:8000/productos/${id}`, {
                method: 'DELETE'
              });
              if (response.ok) {
                Alert.alert("Eliminado", "El producto ha sido borrado.");
                fetchData();
              } else {
                Alert.alert("Error", "No se pudo eliminar el producto.");
              }
            } catch (error) {
              console.error(error);
              Alert.alert("Error de red", "No se pudo conectar con el servidor.");
            }
          }
        }
      ]
    );
  };

  const obtenerNombreCategoria = (catId: number) => {
    const cat = categorias.find((c: any) => c.id === catId);
    return cat ? cat.nombre : 'General';
  };

  return (
    <View className="flex-1 bg-orange-50/50 pt-12 px-4">
      <View className="flex-row justify-between items-center mb-4">
        <TouchableOpacity 
          className="bg-amber-100 border border-amber-200 px-3 py-2 rounded-xl"
          onPress={() => navigation.goBack()}
        >
          <Text className="text-amber-800 font-bold text-xs">← Volver</Text>
        </TouchableOpacity>
        <Text className="text-xl font-extrabold text-amber-900">Gestión de Productos</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View className="bg-white p-4 rounded-2xl shadow-sm border border-amber-100 mb-4">
          <Text className="text-base font-bold text-amber-950 mb-3">
            {editandoId ? '✏️ Editar Producto' : '➕ Agregar Nuevo Producto'}
          </Text>

          <TextInput
            className="bg-orange-50/50 border border-orange-100 p-3 rounded-xl mb-3 text-amber-950"
            placeholder="Nombre del producto (ej. Flan)"
            placeholderTextColor="#9ca3af"
            value={nombre}
            onChangeText={setNombre}
          />

          <TextInput
            className="bg-orange-50/50 border border-orange-100 p-3 rounded-xl mb-3 text-amber-950"
            placeholder="Precio ($)"
            placeholderTextColor="#9ca3af"
            keyboardType="numeric"
            value={precio}
            onChangeText={setPrecio}
          />

          <TextInput
            className="bg-orange-50/50 border border-orange-100 p-3 rounded-xl mb-3 text-amber-950"
            placeholder="Descripción (opcional)"
            placeholderTextColor="#9ca3af"
            value={descripcion}
            onChangeText={setDescripcion}
          />

          <Text className="text-xs font-bold text-amber-900/80 mb-1">Categoría del alimento:</Text>
          <TextInput
            className="bg-orange-50/50 border border-orange-100 p-3 rounded-xl mb-2 text-amber-950"
            placeholder="Escribe la categoría (ej. Postres, Bebidas)"
            placeholderTextColor="#9ca3af"
            value={categoriaNombreInput}
            onChangeText={setCategoriaNombreInput}
          />

          {categorias.length > 0 && (
            <View className="mb-3">
              <Text className="text-[10px] text-amber-800/60 mb-1">Categorías existentes (toca para usar):</Text>
              <View className="h-10">
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
                  {categorias.map((cat: any) => (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setCategoriaNombreInput(cat.nombre)}
                      className="mr-2 bg-orange-100 border border-orange-200 px-3 py-1.5 rounded-lg"
                    >
                      <Text className="text-xs font-bold text-orange-900">{cat.nombre}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
          )}

          <View className="flex-row space-x-2 mt-2">
            <TouchableOpacity 
              className="flex-1 bg-amber-600 p-3 rounded-xl items-center shadow-sm"
              onPress={guardarProducto}
            >
              <Text className="text-white font-bold">
                {editandoId ? 'Actualizar Producto' : 'Guardar Producto'}
              </Text>
            </TouchableOpacity>

            {editandoId && (
              <TouchableOpacity 
                className="bg-red-100 border border-red-200 p-3 rounded-xl items-center justify-center px-4"
                onPress={limpiarFormulario}
              >
                <Text className="text-red-700 font-bold">Cancelar</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <Text className="text-base font-bold text-amber-900 mb-2">Inventario Actual</Text>
        
        {loading ? (
          <ActivityIndicator size="large" color="#f97316" className="mt-4" />
        ) : (
          productos.map((item: any) => (
            <View key={item.id} className="bg-white p-4 rounded-2xl mb-3 shadow-sm border border-amber-100 flex-row justify-between items-center">
              <View className="flex-1 pr-3">
                <View className="flex-row items-center mb-1">
                  <Text className="text-base font-bold text-amber-950 mr-2">{item.nombre}</Text>
                  <View className="bg-orange-100 border border-orange-200 px-2 py-0.5 rounded-md">
                    <Text className="text-orange-900 text-[10px] font-bold">
                      {obtenerNombreCategoria(item.categoria_id)}
                    </Text>
                  </View>
                </View>
                <Text className="text-amber-800/70 text-xs mb-1">{item.descripcion || 'Sin descripción'}</Text>
                <Text className="text-amber-600 font-extrabold">${item.precio.toFixed(2)}</Text>
              </View>

              <View className="flex-row space-x-2">
                <TouchableOpacity 
                  className="bg-orange-100 border border-orange-200 px-3 py-2 rounded-xl justify-center items-center"
                  onPress={() => prepararEdicion(item)}
                >
                  <Text className="text-orange-800 font-bold text-xs">✏️ Editar</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  className="bg-red-100 border border-red-200 px-3 py-2 rounded-xl justify-center items-center"
                  onPress={() => eliminarProducto(item.id)}
                >
                  <Text className="text-red-700 font-bold text-xs">🗑️ Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}