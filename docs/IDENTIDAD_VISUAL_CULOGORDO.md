# CuloGordo — identidad visual y plan de sprites

Estado: referencia visual revisada con preferencia de paleta más crema. Rama: `feature/culogordo-real-cat-visuals`.

## Evidencia revisada
Se revisaron fotografías almacenadas en la rama `main` del repositorio. La referencia incluye etapa de cachorro y etapa adulta. No se modificaron las fotografías originales.

## Identidad visual observada
- Gato doméstico de pelo corto.
- **Color base crema cálido / marfil**, no naranja intenso.
- Marcas atigradas en naranja melocotón suave y canela claro, de contraste moderado.
- Pecho, hocico, barbilla y patas muy claros/blancos.
- Nariz rosada; interior de las orejas rosa suave.
- Ojos de adulto entre verde y ámbar.
- Rayas delicadas en frente, patas, costados y cola.
- Orejas triangulares erguidas; cola con anillos melocotón/canela.
- En la etapa adulta, cuerpo compacto y robusto, con cabeza redondeada.

## Dirección de color
La paleta debe leerse primero como crema y después como atigrado naranja:
- Base: marfil / crema vainilla.
- Luz: crema pálido cálido.
- Sombras: beige tostado suave, nunca gris frío.
- Marcas: melocotón y canela claro, evitando naranja saturado o rojizo.
- Zonas blancas: marfil muy claro.
- Nariz y orejas: rosa empolvado.
- Ojos: verde oliva con matiz ámbar.

Los colores exactos deben calibrarse con las fotografías originales porque la iluminación y el balance de blancos varían entre imágenes. La hoja conceptual más reciente explora esta dirección más crema, pero sigue siendo una guía visual, no un atlas final.

## Reglas de fidelidad
1. El color dominante debe ser crema cálido; el naranja solo define las rayas y algunas zonas del lomo/cabeza.
2. Conservar pecho, hocico, barbilla y calcetines blancos.
3. Mantener las rayas suaves y espaciadas, no manchas grandes.
4. Mantener nariz rosa, ojos verde-ámbar y orejas rosadas.
5. Diferenciar proporciones de cachorro y adulto.
6. No añadir accesorios permanentes ni alterar rasgos sin opción del jugador.

## Etapas y animaciones previstas
- Cachorro: idle, parpadeo, caminar, correr, salto, sentarse y dormir.
- Adulto: idle, parpadeo, caminar, correr, salto, giro, sentarse, dormir, acicalarse, estirarse y jugar.
- Estados expresivos: feliz, curioso, cansado, hambriento, molesto y afectuoso.
- Animaciones de cola y orejas deben poder ejecutarse de forma independiente cuando el atlas final esté preparado.

## Hoja conceptual
Se generó una hoja conceptual de 16-bit para explorar poses y expresiones. Está disponible como referencia visual en esta conversación. **No es todavía un atlas de producción**: el fondo no es transparente y las celdas no tienen una cuadrícula uniforme. No debe conectarse al renderizador como spritesheet sin separar y limpiar cada pose.

## Integración técnica prevista
El juego actual dibuja el gato en un canvas de 80×150 con primitivas y un atlas anterior embebido en `index.html`. La integración segura debe hacerse en una capa separada:
1. Preparar atlas PNG con fondo transparente y celdas de tamaño uniforme.
2. Definir metadatos de frames y animaciones en un módulo independiente.
3. Cargar el atlas con fallback al renderizador actual si falla.
4. Probar en iPhone y pantallas pequeñas; conservar `imageSmoothingEnabled = false`.
5. Solo después de validar el atlas, cambiar el renderizador activo.

## Límites de esta entrega
- No se ha modificado `main` ni `v2-mascota-viva`.
- No se ha hecho merge ni despliegue.
- Las fotografías originales permanecen intactas.
- La hoja conceptual es referencia visual; no se presenta como animación funcional terminada.
