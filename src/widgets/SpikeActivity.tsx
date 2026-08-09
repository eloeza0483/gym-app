/**
 * SPIKE — archivo temporal, se borra en el commit siguiente.
 *
 * No es la feature. Existe solo para probar que la cadena de build funciona
 * antes de escribir nada real:
 *
 *   1. Que el config plugin de `expo-widgets` genera un widget extension que
 *      compila en SDK 57 / RN 0.86 / New Architecture.
 *   2. Que el `Text` con `timerInterval` de `@expo/ui/swift-ui` realmente
 *      tickea nativo, sin JS corriendo. Si esto falla, todo el diseño de la
 *      Live Activity real (que depende de que el reloj corra con la app
 *      suspendida) es inválido y hay que abandonar.
 *   3. Que la función marcada `'widget'` se evalúa de verdad en el proceso
 *      nativo con globals disponibles — por eso construye un `new Date()` a
 *      partir de una prop en vez de recibir la fecha ya hecha.
 *
 * ⚠️ Si el widget sale EN BLANCO (sin error visible), la causa más probable es
 * NativeWind. `babel.config.js` pone `jsxImportSource: "nativewind"` global, y
 * el plugin de widgets (`babel-preset-expo/plugins/widgets-plugin`) stringifica
 * esta función en el `exit` del nodo — o sea DESPUÉS de que el JSX de adentro
 * ya se transformó. Ese string se evalúa en un `JSContext` aparte contra
 * `ExpoWidgets.bundle`, no contra el bundle de la app.
 *
 * El alias que genera babel (`_jsx`) es el mismo con cualquier import source,
 * así que apuntar el pragma de jsx a react en este archivo NO arregla nada — y
 * además rompe `tsc` (el tsconfig de Expo usa `customConditions: react-native`,
 * y de hecho basta con escribir esa directiva dentro de un comentario para que
 * TypeScript la tome como pragma real). Lo que sí podría romper es el preset
 * `nativewind/babel`, si mete helpers propios dentro de la función. En ese caso
 * el arreglo es un bloque `overrides` en `babel.config.js` que desactive
 * nativewind para `src/widgets/**`.
 *
 * Los errores de la extensión NO llegan a Metro — es otro proceso. Se leen en
 * Console.app filtrando por el proceso del widget.
 */
import { Text, VStack } from "@expo/ui/swift-ui";
import { createLiveActivity } from "expo-widgets";

type SpikeProps = {
  startedAt: number;
};

/**
 * La directiva `'widget'` es lo que hace que babel stringifique esta función.
 * Consecuencia: es una caja cerrada tipo worklet — solo ve sus `props`. No
 * puede cerrar sobre variables del módulo ni usar imports en runtime.
 */
function SpikeActivity(props: SpikeProps) {
  "widget";

  const startedAt = new Date(props.startedAt);
  // Cota superior del rango: `timerInterval` es un rango, no una duración.
  const upperBound = new Date(props.startedAt + 4 * 60 * 60 * 1000);

  return {
    banner: (
      <VStack spacing={4}>
        <Text>SPIKE</Text>
        <Text timerInterval={{ lower: startedAt, upper: upperBound }} countsDown={false} />
      </VStack>
    ),
    compactLeading: <Text>⏱</Text>,
    compactTrailing: (
      <Text timerInterval={{ lower: startedAt, upper: upperBound }} countsDown={false} />
    ),
    minimal: <Text>⏱</Text>,
  };
}

export default createLiveActivity<SpikeProps>("SpikeActivity", SpikeActivity);
