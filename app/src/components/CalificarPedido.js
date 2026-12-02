// =====================================================================
// COMPONENTE · Calificar el pedido (dentro del comprobante, mis-pedidos/[id].js)
// Socio: Opina CR, empresa independiente de encuestas de satisfacción.
//
// Props:
//   pedidoId     → número del pedido
//   calificacion → la que ya tiene: { calificacion, comentario } o null
//
//   · Sin calificar → 5 estrellas para tocar, comentario opcional y el botón
//                     "Enviar calificación" (POST /api/pedidos/:id/calificacion).
//   · Ya calificado → muestra sus estrellas y su comentario (no se puede
//                     calificar dos veces; la base del socio lo impide).
// Si Opina CR no responde, se muestra el mensaje de la API y se puede
// intentar de nuevo.
// =====================================================================
import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSesion } from '../context/SesionContext';
import { calificarPedido } from '../services/pedidos';
import Boton from './Boton';
import { COLORES } from '../config/config';

const MAXIMO_COMENTARIO = 200;

// Fila de 5 estrellas. Con alElegir, se pueden tocar.
function Estrellas({ valor, alElegir }) {
  return (
    <View style={estilos.estrellas}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={alElegir ? () => alElegir(n) : undefined} disabled={!alElegir} hitSlop={6}>
          <Ionicons name={n <= valor ? 'star' : 'star-outline'} size={32} color={COLORES.terracota} />
        </Pressable>
      ))}
    </View>
  );
}

export default function CalificarPedido({ pedidoId, calificacion }) {
  const { token } = useSesion();
  const [hecha, setHecha] = useState(calificacion);  // la calificación guardada
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);

  async function enviar() {
    setEnviando(true);
    setError(null);
    try {
      setHecha(await calificarPedido(token, pedidoId, estrellas, comentario.trim() || null));
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  if (hecha) {
    return (
      <View style={estilos.tarjeta}>
        <Text style={estilos.etiqueta}>TU CALIFICACIÓN</Text>
        <Estrellas valor={hecha.calificacion} />
        {hecha.comentario ? <Text style={estilos.comentario}>“{hecha.comentario}”</Text> : null}
        <Text style={estilos.suave}>¡Gracias por tu opinión! La recibió Opina CR.</Text>
      </View>
    );
  }

  return (
    <View style={estilos.tarjeta}>
      <Text style={estilos.etiqueta}>CALIFICÁ TU PEDIDO</Text>
      <Text style={estilos.suave}>¿Qué tal estuvo? Tocá las estrellas.</Text>
      <Estrellas valor={estrellas} alElegir={setEstrellas} />
      <TextInput
        style={estilos.campo}
        placeholder="Comentario (opcional)"
        placeholderTextColor={COLORES.textoSuave}
        value={comentario}
        onChangeText={setComentario}
        maxLength={MAXIMO_COMENTARIO}
        multiline
      />
      {error ? <Text style={estilos.error}>{error}</Text> : null}
      <Boton
        texto={enviando ? 'Enviando…' : 'Enviar calificación'}
        onPress={enviar}
        deshabilitado={estrellas === 0 || enviando}
      />
      <Text style={estilos.nota}>Las opiniones las guarda Opina CR, empresa independiente de encuestas.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: COLORES.cremaClara, borderRadius: 8, padding: 16, marginTop: 16 },
  etiqueta: { color: COLORES.terracota, fontWeight: 'bold', letterSpacing: 2 },
  estrellas: { flexDirection: 'row', gap: 8, marginVertical: 10 },
  campo: {
    borderWidth: 1, borderColor: COLORES.textoSuave, borderRadius: 6, padding: 10,
    minHeight: 60, textAlignVertical: 'top', color: COLORES.texto, backgroundColor: '#FFFFFF',
  },
  comentario: { color: COLORES.texto, fontStyle: 'italic', marginBottom: 6 },
  suave: { color: COLORES.textoSuave, marginTop: 4 },
  nota: { color: COLORES.textoSuave, fontSize: 12, marginTop: 8 },
  error: { color: COLORES.terracotaOscuro, marginTop: 8 },
});
