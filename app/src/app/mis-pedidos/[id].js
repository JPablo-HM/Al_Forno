// =====================================================================
// PANTALLA · Pedido: estado y comprobante
// Ruta: /mis-pedidos/[id]   ·   Historia: HU-08, HU-09
// Quién la ve: solo clientes con sesión iniciada
// Se llega desde: Mis pedidos, o desde Pago al aprobarse el pago
//
// Pide el pedido a la API (GET /api/pedidos/:id, con el token) y muestra:
//   · El estado: "Recibido" y, 10 segundos después de pagar, "Listo para
//     recoger". La API manda segundosParaListo y la pantalla se vuelve a
//     cargar sola justo en ese momento (setTimeout).
//   · El comprobante (HU-08): número, fecha y hora, productos, total,
//     forma de pago ("Visa •••• 1111" o "Teléfono •••• 1111") y la
//     referencia del banco o de PayPal.
//   · La factura electrónica (número y clave) que emite el socio
//     Facturación electrónica. Si no respondió, dice "Factura pendiente".
//   · La calificación del pedido (socio Opina CR): components/CalificarPedido.js
// =====================================================================
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSesion } from '../../context/SesionContext';
import { obtenerPedido } from '../../services/pedidos';
import EtiquetaEstado from '../../components/EtiquetaEstado';
import CalificarPedido from '../../components/CalificarPedido';
import { formatearColones, formatearFecha } from '../../utils/formato';
import { COLORES } from '../../config/config';

export default function DetallePedido() {
  // En /mis-pedidos/15, id vale "15".
  const { id } = useLocalSearchParams();
  const { token } = useSesion();
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState(null);

  const cargar = useCallback(() => {
    obtenerPedido(token, id)
      .then(setPedido)
      .catch((e) => setError(e.message));
  }, [token, id]);

  // Primera carga.
  useEffect(() => {
    cargar();
  }, [cargar]);

  // Si todavía está "Recibido", programa otra carga para cuando pase a
  // "Listo". return () => clearTimeout(...) cancela el temporizador si el
  // cliente sale de la pantalla antes.
  useEffect(() => {
    if (!pedido || pedido.segundosParaListo <= 0) return;
    const temporizador = setTimeout(cargar, pedido.segundosParaListo * 1000 + 500);
    return () => clearTimeout(temporizador);
  }, [pedido, cargar]);

  if (error) {
    return (
      <View style={estilos.centro}>
        <Text style={estilos.error}>{error}</Text>
      </View>
    );
  }
  if (!pedido) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator color={COLORES.terracota} />
      </View>
    );
  }

  const listo = pedido.estado === 'Listo para recoger';

  return (
    <ScrollView style={estilos.fondo} contentContainerStyle={estilos.contenedor}>
      {/* Estado */}
      <View style={[estilos.estado, listo && estilos.estadoListo]}>
        <Ionicons name={listo ? 'checkmark-circle' : 'time-outline'} size={40} color={listo ? '#FFFFFF' : COLORES.terracota} />
        <Text style={[estilos.estadoTitulo, listo && estilos.textoClaro]}>
          {listo ? '¡Tu pedido está listo!' : 'Recibimos tu pedido'}
        </Text>
        <Text style={[estilos.estadoTexto, listo && estilos.textoClaro]}>
          {listo ? 'Ya podés pasar a recogerlo en AL FORNO.' : 'Lo estamos preparando. Esta pantalla se actualiza sola.'}
        </Text>
      </View>

      {/* Comprobante */}
      <View style={estilos.tarjeta}>
        <View style={estilos.fila}>
          <Text style={estilos.etiqueta}>COMPROBANTE</Text>
          <EtiquetaEstado estado={pedido.estado} />
        </View>
        <Text style={estilos.numero}>Pedido #{pedido.id}</Text>
        <Text style={estilos.suave}>{formatearFecha(pedido.fecha)}</Text>
        <Text style={estilos.suave}>Para llevar · Recoger en AL FORNO</Text>

        <View style={estilos.separador} />
        {pedido.productos.map((p) => (
          <View key={p.nombre} style={estilos.fila}>
            <Text style={estilos.texto}>{p.cantidad} × {p.nombre}</Text>
            <Text style={estilos.texto}>{formatearColones(p.subtotal)}</Text>
          </View>
        ))}
        <View style={estilos.separador} />

        <View style={estilos.fila}>
          <Text style={estilos.totalTexto}>Total pagado</Text>
          <Text style={estilos.totalTexto}>{formatearColones(pedido.total)}</Text>
        </View>
        <View style={[estilos.fila, { marginTop: 8 }]}>
          <Text style={estilos.suave}>{pedido.metodo_pago}</Text>
          <Text style={estilos.suave}>{pedido.detalle_pago}</Text>
        </View>
        <View style={estilos.fila}>
          <Text style={estilos.suave}>{pedido.metodo_pago === 'PayPal' ? 'Referencia de PayPal' : 'Referencia del banco'}</Text>
          <Text style={estilos.suave}>{pedido.referencia_pago}</Text>
        </View>

        {/* Factura electrónica (la emite el socio Facturación electrónica) */}
        <View style={estilos.separador} />
        <Text style={estilos.etiqueta}>FACTURA ELECTRÓNICA</Text>
        {pedido.factura ? (
          <>
            <Text style={estilos.texto}>N.º {pedido.factura.numero}</Text>
            <Text style={estilos.clave}>Clave: {pedido.factura.clave}</Text>
            <Text style={estilos.suave}>Te enviamos la factura a tu correo.</Text>
          </>
        ) : (
          <Text style={estilos.suave}>Factura pendiente: se emitirá cuando el servicio de facturación responda.</Text>
        )}
      </View>

      {/* Calificación (la guarda el socio Opina CR). key: si llega otra
          calificación al recargar, el componente empieza de nuevo con ella. */}
      <CalificarPedido
        key={pedido.calificacion ? 'calificado' : 'sin-calificar'}
        pedidoId={pedido.id}
        calificacion={pedido.calificacion}
      />
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  fondo: { backgroundColor: COLORES.crema },
  contenedor: { padding: 16, paddingBottom: 32 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: COLORES.crema },
  estado: { alignItems: 'center', backgroundColor: COLORES.cremaClara, borderRadius: 8, padding: 20, marginBottom: 16 },
  estadoListo: { backgroundColor: COLORES.terracota },
  estadoTitulo: { fontSize: 20, fontWeight: 'bold', color: COLORES.texto, marginTop: 8 },
  estadoTexto: { color: COLORES.textoSuave, marginTop: 4, textAlign: 'center' },
  textoClaro: { color: '#FFFFFF' },
  tarjeta: { backgroundColor: COLORES.cremaClara, borderRadius: 8, padding: 16 },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  etiqueta: { color: COLORES.terracota, fontWeight: 'bold', letterSpacing: 2 },
  numero: { fontSize: 22, fontWeight: 'bold', color: COLORES.texto, marginTop: 8 },
  suave: { color: COLORES.textoSuave, marginTop: 2 },
  separador: { height: 1, backgroundColor: COLORES.crema, marginVertical: 12 },
  texto: { color: COLORES.texto, fontSize: 15, flexShrink: 1 },
  totalTexto: { fontSize: 17, fontWeight: 'bold', color: COLORES.texto },
  clave: { color: COLORES.textoSuave, fontSize: 12, marginTop: 4 },
  error: { color: COLORES.terracotaOscuro, textAlign: 'center' },
});
