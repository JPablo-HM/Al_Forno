// =====================================================================
// SECCIÓN · Opiniones de los clientes (dentro de la pantalla Inicio)
// Datos: GET /api/opiniones (services/informacion.js)
//
// Opina CR (socio comercial, empresa independiente de encuestas) guarda
// las calificaciones que los clientes le ponen a sus pedidos y calcula el
// promedio. Aquí se muestra ese promedio: "★ 4,4 · 9 opiniones".
// Si Opina CR no responde o todavía no hay opiniones, la sección no se
// muestra: no es información indispensable para el cliente.
// =====================================================================
import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { obtenerOpiniones } from '../services/informacion';
import { COLORES } from '../config/config';

export default function SeccionOpiniones() {
  const [resumen, setResumen] = useState(null);

  // Se ejecuta una sola vez, cuando la sección aparece. Si falla, queda vacía.
  useEffect(() => {
    obtenerOpiniones().then(setResumen).catch(() => {});
  }, []);

  if (!resumen || !resumen.cantidad) return null;

  // 4.4 → "4,4" (coma decimal, como en Costa Rica)
  const promedio = Number(resumen.promedio).toFixed(1).replace('.', ',');

  return (
    <View style={estilos.tarjeta}>
      <Text style={estilos.titulo}>LO QUE DICEN NUESTROS CLIENTES</Text>
      <View style={estilos.fila}>
        <Ionicons name="star" size={28} color={COLORES.terracota} />
        <Text style={estilos.promedio}>{promedio}</Text>
        <Text style={estilos.cantidad}>
          de 5 · {resumen.cantidad} {resumen.cantidad === 1 ? 'opinión' : 'opiniones'}
        </Text>
      </View>
      <Text style={estilos.nota}>Medido por Opina CR, empresa independiente de encuestas.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: COLORES.cremaClara, borderRadius: 8, padding: 16, marginBottom: 16 },
  titulo: { color: COLORES.terracota, fontWeight: 'bold', letterSpacing: 2, marginBottom: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  promedio: { fontSize: 28, fontWeight: 'bold', color: COLORES.texto },
  cantidad: { color: COLORES.textoSuave, fontSize: 15 },
  nota: { color: COLORES.textoSuave, fontSize: 12, marginTop: 8 },
});
