// =====================================================================
// SECCIÓN · Datos curiosos de AL FORNO (dentro de la pantalla Inicio)
// Datos: fijos aquí (no usan la API ni la base).
//
// Una tarjeta muestra un dato a la vez. El cliente pasa de uno a otro con
// las flechas ‹ ›, o toca un puntito para ir directo a ese dato. Arriba
// dice en cuál va ("3 de 9"). Al abrir Inicio empieza en un dato al azar,
// así cada vez se ve uno distinto.
// Para agregar o cambiar un dato, se edita la lista DATOS.
// =====================================================================
import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORES } from '../config/config';

// icono: nombre de Ionicons (https://icons.expo.fyi) · texto: el dato
const DATOS = [
  { icono: 'flame', texto: 'Nuestras pizzas se hornean en horno de leña, que les da ese sabor ahumado.' },
  { icono: 'time', texto: 'Nuestra masa reposa varias horas antes de hornearse; por eso queda suave y fácil de digerir.' },
  { icono: 'flag', texto: 'La Margherita lleva los colores de la bandera de Italia: rojo del tomate, blanco de la mozzarella y verde de la albahaca.' },
  { icono: 'pizza', texto: 'La Cuatro Quesos lleva mozzarella, gorgonzola, parmesano y fontina en una sola pizza.' },
  { icono: 'earth', texto: 'La Hawaiana no es de Hawái: la inventaron en Canadá.' },
  { icono: 'beer', texto: 'En AL FORNO todas las cervezas son costarricenses.' },
  { icono: 'location', texto: 'Estamos en Cartago, en Los Ángeles.' },
  { icono: 'moon', texto: 'Los viernes y sábados abrimos hasta la 1 a.m.' },
  { icono: 'star', texto: 'Las opiniones que ves en Inicio las guarda Opina CR, una empresa aparte, así que nadie las puede cambiar.' },
];

export default function SeccionDatosCuriosos() {
  // Posición del dato que se ve (0 = el primero). useState con una función:
  // el número al azar se calcula una sola vez, cuando aparece la sección.
  const [actual, setActual] = useState(() => Math.floor(Math.random() * DATOS.length));

  // Las flechas dan la vuelta: después del último sigue el primero y al revés.
  // % (residuo) hace esa vuelta: (8 + 1) % 9 = 0.
  const siguiente = () => setActual((actual + 1) % DATOS.length);
  const anterior = () => setActual((actual - 1 + DATOS.length) % DATOS.length);

  const dato = DATOS[actual];

  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.encabezado}>
        <Text style={estilos.titulo}>¿SABÍAS QUE…?</Text>
        <Text style={estilos.contador}>{actual + 1} de {DATOS.length}</Text>
      </View>

      <View style={estilos.fila}>
        <Pressable onPress={anterior} style={estilos.flecha} hitSlop={8} accessibilityLabel="Dato anterior">
          <Ionicons name="chevron-back" size={22} color={COLORES.terracota} />
        </Pressable>

        <View style={estilos.centro}>
          <Ionicons name={dato.icono} size={28} color={COLORES.terracota} />
          <Text style={estilos.texto}>{dato.texto}</Text>
        </View>

        <Pressable onPress={siguiente} style={estilos.flecha} hitSlop={8} accessibilityLabel="Dato siguiente">
          <Ionicons name="chevron-forward" size={22} color={COLORES.terracota} />
        </Pressable>
      </View>

      {/* Un puntito por dato; el activo es más largo y de color terracota */}
      <View style={estilos.puntos}>
        {DATOS.map((_, i) => (
          <Pressable
            key={i}
            onPress={() => setActual(i)}
            hitSlop={6}
            style={[estilos.punto, i === actual && estilos.puntoActivo]}
            accessibilityLabel={`Ver dato ${i + 1}`}
          />
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: { backgroundColor: COLORES.cremaClara, borderRadius: 8, padding: 16, marginBottom: 16 },
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  titulo: { color: COLORES.terracota, fontWeight: 'bold', letterSpacing: 2 },
  contador: { color: COLORES.textoSuave, fontSize: 13 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flecha: {
    width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: COLORES.terracotaClaro,
    alignItems: 'center', justifyContent: 'center',
  },
  // minHeight: la tarjeta no cambia de alto entre un dato corto y uno largo
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 120 },
  texto: { color: COLORES.texto, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  puntos: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORES.crema },
  puntoActivo: { width: 18, backgroundColor: COLORES.terracota },
});
