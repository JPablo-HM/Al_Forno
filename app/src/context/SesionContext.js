// Sesión del usuario: quién está usando la app y con qué rol.
// La navegación (src/app/_layout.js) decide qué pantallas mostrar según
// este estado: visitante o CLIENTE.
//
// En el celular la sesión vive solo en memoria: al cerrar la app se pierde
// y hay que iniciar sesión de nuevo (decisión del proyecto). En la versión
// web se guarda además mientras la pestaña esté abierta, para que recargar
// la página no cierre la sesión (utils/almacenWeb.js).
//
// token: lo entrega la API al iniciar sesión o registrarse. Las pantallas
// que piden datos del usuario (perfil, pedidos, reservas) lo mandan a la
// API con pedir(ruta, { token }).
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { leer, guardar } from '../utils/almacenWeb';

// createContext crea un "canal" para compartir datos con toda la app sin
// pasarlos de pantalla en pantalla.
const SesionContext = createContext(null);

// El Provider guarda el estado y lo pone a disposición de todo lo que
// envuelve. En _layout.js envuelve la app completa.
export function SesionProvider({ children }) {
  // null = visitante sin sesión
  // { id, nombre_completo, correo, rol: 'CLIENTE' } = sesión iniciada
  // (lo que devuelve la API en POST /api/auth/login o /registro)
  // En web arranca con lo guardado en la pestaña (si recargó la página).
  const [usuario, setUsuario] = useState(() => leer('alforno_usuario'));
  const [token, setToken] = useState(() => leer('alforno_token'));

  // En web, cada cambio se guarda en la pestaña (en el celular no hace nada).
  useEffect(() => {
    guardar('alforno_usuario', usuario);
    guardar('alforno_token', token);
  }, [usuario, token]);

  // useMemo arma este objeto solo cuando cambian usuario o token, así las
  // pantallas no se vuelven a dibujar sin necesidad.
  const valor = useMemo(
    () => ({
      usuario,
      token,
      // ?. (encadenamiento opcional): si usuario es null no falla, da undefined.
      esCliente: usuario?.rol === 'CLIENTE',
      // Al cambiar el usuario, _layout.js recalcula qué pantallas se permiten.
      iniciarSesion: (datosUsuario, nuevoToken = null) => {
        setUsuario(datosUsuario);
        setToken(nuevoToken);
      },
      cerrarSesion: () => {
        setUsuario(null);
        setToken(null);
      },
    }),
    [usuario, token]
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

// Hook para leer la sesión desde cualquier pantalla, por ejemplo:
//   const { usuario, esCliente, cerrarSesion } = useSesion();
// Si se usa fuera del Provider, avisa con un error claro.
export function useSesion() {
  const contexto = useContext(SesionContext);
  if (!contexto) throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  return contexto;
}
